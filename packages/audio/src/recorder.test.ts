import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { microphone } from './microphone.ts';
import { createRecorder, RecorderError } from './recorder.ts';

/** A microphone, as far as the recorder can see it. */
class FakeTrack extends EventTarget {
  stopped = false;
  stop() {
    this.stopped = true;
  }
}
class FakeStream {
  readonly track = new FakeTrack();
  getTracks = () => [this.track];
}

class FakeMediaRecorder {
  static formats = ['audio/webm;codecs=opus', 'audio/webm'];
  static all: FakeMediaRecorder[] = [];
  static isTypeSupported = (format: string) => FakeMediaRecorder.formats.includes(format);
  static sound = 'sound';
  state: 'inactive' | 'recording' = 'inactive';
  mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(_stream: unknown, { mimeType }: { mimeType: string }) {
    this.mimeType = mimeType;
    FakeMediaRecorder.all.push(this);
  }
  start() {
    this.state = 'recording';
  }
  stop() {
    if (this.state === 'inactive') throw new DOMException('Not recording', 'InvalidStateError');
    this.state = 'inactive';
    // Browsers deliver the last piece and the end a moment later.
    setTimeout(() => {
      this.ondataavailable?.({ data: new Blob([FakeMediaRecorder.sound]) });
      this.onstop?.();
    }, 5);
  }
}

/** What the level meter needs. */
const room = { loudness: 0.1, closed: 0 };
class FakeAudioContext {
  state = 'running';
  close() {
    room.closed++;
    return Promise.resolve();
  }
}
class FakeAnalyser {
  fftSize = 1024;
  getFloatTimeDomainData(samples: Float32Array) {
    samples.fill(room.loudness);
  }
}

let stream: FakeStream;
const getUserMedia = vi.fn(async () => (stream = new FakeStream()));
const codeOf = (promise: Promise<unknown>) => promise.then(() => 'fine', (error: unknown) => (error instanceof RecorderError ? error.code : error));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('AnalyserNode', FakeAnalyser);
  vi.stubGlobal('MediaStreamAudioSourceNode', class { connect() {} });
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  Object.assign(room, { loudness: 0.1, closed: 0 });
  FakeMediaRecorder.all = [];
  FakeMediaRecorder.formats = ['audio/webm;codecs=opus', 'audio/webm'];
  FakeMediaRecorder.sound = 'sound';
  getUserMedia.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  expect(microphone.active).toBe(false);
});

describe('recorder', () => {
  it('records, shows level and time, and gives the microphone back', async () => {
    const recorder = createRecorder();
    expect(recorder.recording).toBe(false);
    expect(recorder.level).toBe(0);
    await recorder.start();
    expect(microphone.active).toBe(true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(recorder.recording).toBe(true);
    expect(recorder.elapsedMs).toBeCloseTo(1500, -1);
    expect(recorder.level).toBeGreaterThan(0.5);
    expect(recorder.level).toBeLessThanOrEqual(1);

    const stopping = recorder.stop();
    await vi.advanceTimersByTimeAsync(10);
    const recording = await stopping;
    expect(recording.mime).toBe('audio/webm');
    expect(new TextDecoder().decode(recording.bytes)).toBe('sound');
    expect(recording.durationMs).toBeCloseTo(1505, -1);
    expect(recorder.recording).toBe(false);
    expect(stream.track.stopped).toBe(true);
    expect(room.closed).toBe(1);
    expect(microphone.active).toBe(false);
  });

  it('ends by itself when the time is up, says so, and keeps the recording', async () => {
    const onEnded = vi.fn();
    const recorder = createRecorder({ maxSeconds: 3, onEnded });
    await recorder.start();
    await vi.advanceTimersByTimeAsync(2900);
    expect(onEnded).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(onEnded).toHaveBeenCalledOnce();
    expect(recorder.recording).toBe(false);
    expect((await recorder.stop()).durationMs).toBeCloseTo(3005, -1);
  });
  it('never records for longer than a minute', async () => {
    const onEnded = vi.fn();
    const recorder = createRecorder({ maxSeconds: 1000, onEnded });
    await recorder.start();
    await vi.advanceTimersByTimeAsync(60_100);
    expect(onEnded).toHaveBeenCalledOnce();
    recorder.cancel();
  });
  it('keeps what there is when the microphone is unplugged', async () => {
    const onEnded = vi.fn();
    const recorder = createRecorder({ onEnded });
    await recorder.start();
    await vi.advanceTimersByTimeAsync(500);
    FakeMediaRecorder.all[0].stop();
    await vi.advanceTimersByTimeAsync(10);
    expect(onEnded).toHaveBeenCalledOnce();
    expect((await recorder.stop()).bytes.length).toBeGreaterThan(0);
  });

  it('chooses the format of Apple in Safari, because older iPads cannot play the other', async () => {
    vi.stubGlobal('GestureEvent', class {});
    FakeMediaRecorder.formats.push('audio/mp4');
    const recorder = createRecorder();
    await recorder.start();
    const stopping = recorder.stop();
    await vi.advanceTimersByTimeAsync(10);
    expect((await stopping).mime).toBe('audio/mp4');
  });
  it('explains why it cannot record', async () => {
    const names = { NotAllowedError: 'denied', SecurityError: 'denied', NotFoundError: 'no-microphone', NotReadableError: 'busy', TypeError: 'unsupported' };
    for (const [name, code] of Object.entries(names)) {
      getUserMedia.mockRejectedValueOnce(new DOMException('No', name));
      expect(await codeOf(createRecorder().start())).toBe(code);
      expect(microphone.active).toBe(false);
    }
    FakeMediaRecorder.formats = [];
    expect(await codeOf(createRecorder().start())).toBe('unsupported');
    FakeMediaRecorder.formats = ['audio/webm'];
    vi.stubGlobal('navigator', {});
    expect(await codeOf(createRecorder().start())).toBe('unsupported');
  });
  it('notices a microphone that is switched off, but does not judge it too early', async () => {
    room.loudness = 0;
    const recorder = createRecorder();
    const outcomeAfter = async (ms: number) => {
      await recorder.start();
      await vi.advanceTimersByTimeAsync(ms);
      expect(recorder.level).toBe(0);
      const outcome = codeOf(recorder.stop());
      await vi.advanceTimersByTimeAsync(10);
      return outcome;
    };
    expect(await outcomeAfter(1000)).toBe('silent');
    expect(await outcomeAfter(100)).toBe('fine');
  });
  it('never hands over an empty file', async () => {
    FakeMediaRecorder.sound = '';
    const recorder = createRecorder();
    await recorder.start();
    await vi.advanceTimersByTimeAsync(1000);
    const outcome = codeOf(recorder.stop());
    await vi.advanceTimersByTimeAsync(10);
    expect(await outcome).toBe('silent');
  });
  it('never throws a word away that only the meter has missed', async () => {
    room.loudness = 0;
    const heard = new Float32Array(1000);
    vi.stubGlobal('OfflineAudioContext', class { decodeAudioData = async () => ({ getChannelData: () => heard }); });
    const outcome = async () => {
      const recorder = createRecorder();
      await recorder.start();
      await vi.advanceTimersByTimeAsync(1000);
      const result = codeOf(recorder.stop());
      await vi.advanceTimersByTimeAsync(10);
      return result;
    };
    expect(await outcome()).toBe('silent');
    heard[700] = 0.02;
    expect(await outcome()).toBe('fine');
  });

  describe('where the browser promises files and makes empty ones, as on Linux', () => {
    const BLOCK = 8192;
    /** What the microphone hears next. */
    let hear: (value: number) => void;
    beforeEach(() => {
      FakeMediaRecorder.formats = ['audio/mp4'];
      const collector = { onaudioprocess: null as ((event: unknown) => void) | null, connect() {}, disconnect() {} };
      hear = (value) => collector.onaudioprocess?.({ inputBuffer: { getChannelData: () => new Float32Array(BLOCK).fill(value) } });
      vi.stubGlobal('AudioContext', class extends FakeAudioContext { sampleRate = 48_000; createScriptProcessor = () => collector; });
      vi.stubGlobal('MediaStreamAudioSourceNode', class { connect() {} disconnect() {} });
    });

    it('writes down the samples, from the first sound on', async () => {
      const recorder = createRecorder();
      let isReady = false;
      const starting = recorder.start().then(() => (isReady = true));
      await vi.advanceTimersByTimeAsync(1500);
      hear(0);
      await vi.advanceTimersByTimeAsync(0);
      expect(isReady).toBe(false);
      hear(0.5);
      await starting;
      expect(recorder.elapsedMs).toBeLessThan(5);
      hear(0);
      const stopping = recorder.stop();
      hear(-0.25);
      await vi.advanceTimersByTimeAsync(0);
      hear(1);
      const { bytes, mime } = await stopping;
      expect(mime).toBe('audio/wav');
      expect(FakeMediaRecorder.all).toEqual([]);
      const view = new DataView(bytes.buffer);
      expect(view.getUint32(24, true)).toBe(24_000);
      expect(bytes.length).toBe(44 + 3 * BLOCK);
      expect([0, 1, 2].map((block) => view.getInt16(44 + block * BLOCK, true) / 32767)).toEqual([0.5, 0, -0.25].map((value) => expect.closeTo(value, 3)));
      expect(room.closed).toBe(2);
      expect(stream.track.stopped).toBe(true);
    });
    it('keeps what there is when the microphone is unplugged', async () => {
      const onEnded = vi.fn();
      const recorder = createRecorder({ onEnded });
      const starting = recorder.start();
      await vi.advanceTimersByTimeAsync(0);
      hear(0.5);
      await starting;
      stream.track.dispatchEvent(new Event('ended'));
      await vi.advanceTimersByTimeAsync(0);
      expect(onEnded).toHaveBeenCalledOnce();
      expect((await recorder.stop()).bytes.length).toBe(44 + BLOCK);
    });
    it('does not wait for ever for a microphone that is switched off', async () => {
      room.loudness = 0;
      const recorder = createRecorder();
      const starting = recorder.start();
      await vi.advanceTimersByTimeAsync(4000);
      await starting;
      const stopping = codeOf(recorder.stop());
      await vi.advanceTimersByTimeAsync(400);
      expect(await stopping).toBe('silent');
    });
    it('can be cancelled while it waits for the first sound', async () => {
      const recorder = createRecorder();
      const starting = codeOf(recorder.start());
      await vi.advanceTimersByTimeAsync(500);
      recorder.cancel();
      hear(0.5);
      expect(await starting).toBe('cancelled');
      expect(stream.track.stopped).toBe(true);
      await vi.advanceTimersByTimeAsync(400);
      expect(room.closed).toBe(1);
    });
  });

  it('can be cancelled, even while the question for the microphone is still open', async () => {
    const recorder = createRecorder();
    await recorder.start();
    recorder.cancel();
    expect(recorder.recording).toBe(false);
    expect(microphone.active).toBe(false);
    await vi.advanceTimersByTimeAsync(10);
    expect(stream.track.stopped).toBe(true);
    expect(await codeOf(recorder.stop())).toBe('cancelled');

    let answer: (granted: FakeStream) => void = () => {};
    getUserMedia.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const starting = codeOf(recorder.start());
    recorder.cancel();
    const late = new FakeStream();
    answer(late);
    expect(await starting).toBe('cancelled');
    expect(late.track.stopped).toBe(true);
    expect(recorder.recording).toBe(false);
  });
  it('throws an unfinished recording away when the next one begins', async () => {
    const onEnded = vi.fn();
    const recorder = createRecorder({ onEnded });
    await recorder.start();
    const first = stream;
    await vi.advanceTimersByTimeAsync(300);
    await recorder.start();
    await vi.advanceTimersByTimeAsync(700);
    expect(first.track.stopped).toBe(true);
    expect(stream.track.stopped).toBe(false);
    expect(microphone.active).toBe(true);
    expect(recorder.elapsedMs).toBeCloseTo(700, -1);
    const stopping = recorder.stop();
    await vi.advanceTimersByTimeAsync(10);
    expect((await stopping).durationMs).toBeCloseTo(705, -1);
    expect(onEnded).not.toHaveBeenCalled();
  });
});
