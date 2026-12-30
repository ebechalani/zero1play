import { encodeWav } from './synth/wav.ts';

/** Writes down what a microphone hears. */
export interface Writer {
  /** The kind of file, possibly with codec parameters. */
  readonly format: string;
  /** Settles when it is over, also when the microphone was unplugged. Empty when nothing was heard. */
  readonly sound: Promise<Uint8Array<ArrayBuffer>>;
  /** Does nothing when it is over already. */
  stop(): void;
}

/** The usual way: the browser does it, and makes a small file. */
export function browserWriter(stream: MediaStream, format: string, bitsPerSecond: number): Writer {
  const recorder = new MediaRecorder(stream, { mimeType: format, audioBitsPerSecond: bitsPerSecond });
  const chunks: Blob[] = [];
  recorder.ondataavailable = ({ data }) => chunks.push(data);
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));
  recorder.start();
  return {
    get format() {
      return recorder.mimeType || format;
    },
    sound: stopped.then(async () => new Uint8Array(await new Blob(chunks).arrayBuffer())),
    stop() {
      if (recorder.state !== 'inactive') recorder.stop();
    },
  };
}

/** A long one, because the page may be busy drawing when the next one arrives. */
const BLOCK = 8192;
/** The microphones of Linux need up to two seconds before anything arrives. */
const PATIENCE_MS = 4000;
/** Longer than a block takes. */
const LAST_BLOCK_MS = 400;

/**
 * For browsers that cannot write a file: collects the samples themselves, which every
 * device can play. It is ready with the first sound, so that no word gets lost.
 */
export async function sampleWriter(stream: MediaStream): Promise<Writer> {
  const context = new AudioContext();
  const source = new MediaStreamAudioSourceNode(context, { mediaStream: stream });
  // The modern way needs a script file of its own, and this one works in all of these browsers.
  const collector = context.createScriptProcessor(BLOCK, 1, 1);
  const blocks: Float32Array[] = [];
  let isLast = false;
  let end = () => {};
  const ended = new Promise<void>((resolve) => (end = resolve));

  await new Promise<void>((begin) => {
    setTimeout(begin, PATIENCE_MS);
    collector.onaudioprocess = ({ inputBuffer }) => {
      const samples = inputBuffer.getChannelData(0);
      if (blocks.length === 0 && samples.every((value) => value === 0)) return;
      // Half as many are plenty for a voice.
      blocks.push(Float32Array.from({ length: BLOCK / 2 }, (_, i) => (samples[2 * i] + samples[2 * i + 1]) / 2));
      begin();
      if (isLast) end();
    };
    source.connect(collector);
    // Without an exit some browsers do not start it. Nothing comes out of it.
    collector.connect(context.destination);
    for (const track of stream.getTracks()) track.addEventListener('ended', end);
  });

  return {
    format: 'audio/wav',
    sound: ended.then(() => {
      collector.onaudioprocess = null;
      source.disconnect();
      collector.disconnect();
      const rate = context.sampleRate / 2;
      void context.close();
      if (blocks.length === 0) return new Uint8Array();
      const all = new Float32Array((blocks.length * BLOCK) / 2);
      blocks.forEach((block, i) => all.set(block, (i * BLOCK) / 2));
      return encodeWav(all, rate);
    }),
    stop() {
      // The end of the last word is still on its way.
      isLast = true;
      setTimeout(end, LAST_BLOCK_MS);
    },
  };
}
