import { MIME_EXTENSIONS, type Mime } from '@zero1/core';
import { microphone } from './microphone.ts';
import { browserWriter, sampleWriter, type Writer } from './writer.ts';

export type RecorderErrorCode =
  /** Somebody said no, or the system does not allow this app to listen. */
  | 'denied'
  | 'no-microphone'
  /** Another program uses the microphone, or it does not answer. */
  | 'busy'
  /** This browser or device cannot record. */
  | 'unsupported'
  /** The recording is empty: the microphone is muted. */
  | 'silent'
  /** `cancel` was called, or there is no recording to stop. */
  | 'cancelled';

export class RecorderError extends Error {
  readonly code: RecorderErrorCode;

  constructor(code: RecorderErrorCode, cause?: unknown) {
    super(`Recording failed: ${code}`, { cause });
    this.name = 'RecorderError';
    this.code = code;
  }
}

export interface Recording {
  bytes: Uint8Array<ArrayBuffer>;
  /** Without codec parameters, as the library stores it. */
  mime: Mime;
  durationMs: number;
}

export interface Recorder {
  /** Asks for the microphone and begins. An unfinished recording is thrown away. Rejects with a RecorderError. */
  start(): Promise<void>;
  /** Finishes and hands over the recording, also after it ended by itself. Rejects with a RecorderError. */
  stop(): Promise<Recording>;
  cancel(): void;
  readonly recording: boolean;
  /** How loud it is right now, 0 to 1. Read it in every frame to draw a meter. */
  readonly level: number;
  readonly elapsedMs: number;
}

export interface RecorderOptions {
  /** 60 by default, which is also the most. */
  maxSeconds?: number;
  /** The recording ended by itself: the time is up, or the microphone was unplugged. `stop` returns what there is. */
  onEnded?: () => void;
}

const LIMIT_SECONDS = 60;
/** Plenty for a voice, and a minute stays below half a megabyte. */
const BITS_PER_SECOND = 64_000;

/** What the browser can write by itself, if anything. */
function pickFormat(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const opus = ['audio/webm;codecs=opus', 'audio/webm'];
  const aac = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4'];
  // New versions of Safari write both, but older iPads can only play the second. Nobody else
  // needs that one, and the browser engine of Linux promises it but makes empty files.
  const formats = 'GestureEvent' in globalThis ? [...aac, ...opus] : opus;
  return formats.find((format) => MediaRecorder.isTypeSupported(format));
}

function codeOf(error: unknown): RecorderErrorCode {
  switch (error instanceof DOMException ? error.name : '') {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'no-microphone';
    case 'NotReadableError':
    case 'AbortError':
    case 'InvalidStateError':
      return 'busy';
    default:
      return 'unsupported';
  }
}

interface Meter {
  read(): number;
  /** Not a single sound has been noticed for a while. A working microphone is hardly ever perfectly silent. */
  readonly mute: boolean;
  close(): void;
}

const LOOK_EVERY_MS = 50;
/** Some microphones need this many looks before they deliver anything. */
const PATIENT_LOOKS = 6;

function createMeter(stream: MediaStream): Meter {
  const context = new AudioContext();
  const analyser = new AnalyserNode(context, { fftSize: 1024 });
  new MediaStreamAudioSourceNode(context, { mediaStream: stream }).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let looks = 0;
  let heard = false;

  function read(): number {
    analyser.getFloatTimeDomainData(samples);
    const energy = samples.reduce((sum, value) => sum + value * value, 0) / samples.length;
    if (energy > 0) heard = true;
    // From a quiet room (-55 dB) to a loud voice close to the microphone (-10 dB).
    return Math.max(0, Math.min(1, (10 * Math.log10(energy) + 55) / 45));
  }
  // Looks by itself as well, in case nobody draws the level.
  const timer = setInterval(() => {
    if (context.state === 'running') looks++;
    read();
  }, LOOK_EVERY_MS);

  return {
    read,
    get mute() {
      return looks >= PATIENT_LOOKS && !heard;
    },
    close() {
      clearInterval(timer);
      void context.close();
    },
  };
}

/** Below this there is only the hiss that the format itself adds. */
const AUDIBLE = 0.001;

/** The meter just takes samples, and could miss a short word. Before a recording is thrown away, all of it is examined. */
async function isEmpty(bytes: Uint8Array<ArrayBuffer>): Promise<boolean> {
  try {
    const sound = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(bytes.slice().buffer);
    return sound.getChannelData(0).every((value) => Math.abs(value) < AUDIBLE);
  } catch {
    return true;
  }
}

interface Session {
  readonly meter: Meter;
  readonly startedAt: number;
  endedAt: number | null;
  readonly result: Promise<Recording>;
  /** Ends the recording, if it is still going on. */
  finish(): void;
}

function record(stream: MediaStream, writer: Writer, seconds: number, onEnded: () => void): Session {
  let asked = false;
  const session: Session = {
    meter: createMeter(stream),
    startedAt: performance.now(),
    endedAt: null,
    result: writer.sound.then(collect),
    finish() {
      asked = true;
      writer.stop();
    },
  };
  const timer = setTimeout(writer.stop, seconds * 1000);
  // Whoever calls `stop` gets the error. Until then nobody is listening.
  session.result.catch(() => {});
  return session;

  async function collect(bytes: Uint8Array<ArrayBuffer>): Promise<Recording> {
    const { meter, startedAt } = session;
    const { mute } = meter;
    session.endedAt = performance.now();
    clearTimeout(timer);
    meter.close();
    // Gives the microphone back at once, so that its light goes out.
    for (const track of stream.getTracks()) track.stop();
    if (!asked) onEnded();
    const mime = writer.format.split(';')[0].trim();
    if (!(mime in MIME_EXTENSIONS)) throw new RecorderError('unsupported');
    if (bytes.length === 0 || (mute && (await isEmpty(bytes)))) throw new RecorderError('silent');
    return { bytes, mime: mime as Mime, durationMs: Math.round(session.endedAt - startedAt) };
  }
}

/** Records a voice. While it does, the audio engine keeps quiet. */
export function createRecorder({ maxSeconds = LIMIT_SECONDS, onEnded }: RecorderOptions = {}): Recorder {
  let session: Session | null = null;
  /** Counts attempts. A permission that arrives after `cancel` belongs to an earlier one. */
  let attempt = 0;
  let quietOver = () => {};

  function cancel(): void {
    attempt++;
    session?.finish();
    session = null;
    quietOver();
  }

  return {
    async start() {
      cancel();
      const mine = attempt;
      if (!navigator.mediaDevices) throw new RecorderError('unsupported');
      const over = microphone.open();
      quietOver = over;
      let stream: MediaStream | undefined;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        if (mine !== attempt) throw new RecorderError('cancelled');
        const format = pickFormat();
        const writer = format ? browserWriter(stream, format, BITS_PER_SECOND) : await sampleWriter(stream);
        if (mine !== attempt) {
          writer.stop();
          throw new RecorderError('cancelled');
        }
        const now = record(stream, writer, Math.min(LIMIT_SECONDS, maxSeconds), () => {
          if (session === now) onEnded?.();
        });
        session = now;
        now.result.catch(() => {}).finally(over);
      } catch (error) {
        over();
        for (const track of stream?.getTracks() ?? []) track.stop();
        throw error instanceof RecorderError ? error : new RecorderError(mine === attempt ? codeOf(error) : 'cancelled', error);
      }
    },
    async stop() {
      const now = session;
      if (!now) throw new RecorderError('cancelled');
      now.finish();
      try {
        return await now.result;
      } finally {
        if (session === now) session = null;
      }
    },
    cancel,
    get recording() {
      return session !== null && session.endedAt === null;
    },
    get level() {
      return session && session.endedAt === null ? session.meter.read() : 0;
    },
    get elapsedMs() {
      return session ? (session.endedAt ?? performance.now()) - session.startedAt : 0;
    },
  };
}
