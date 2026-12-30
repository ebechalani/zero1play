import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Answer, Question } from './encode.ts';

/** What a worker does is up to the test. */
class FakeWorker {
  static all: FakeWorker[] = [];
  asked: { question: Question; handedOver: unknown[] }[] = [];
  private listeners = new Map<string, (event: unknown) => void>();
  constructor() {
    FakeWorker.all.push(this);
  }
  addEventListener = (type: string, listener: (event: unknown) => void) => this.listeners.set(type, listener);
  postMessage = (question: Question, handedOver: unknown[]) => this.asked.push({ question, handedOver });
  say = (data: Answer) => this.listeners.get('message')!({ data });
  break = () => this.listeners.get('error')!({ preventDefault() {} });
}
const bitmap = (width: number, height: number) => ({ width, height }) as ImageBitmap;
const settled = () => vi.advanceTimersByTimeAsync(1);

/** Files that were written on this side, by their type. */
let written: string[];
/** How see-through the pictures are. */
let alpha: number;
let encode: (bitmap: ImageBitmap) => Promise<Blob>;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  FakeWorker.all = [];
  written = [];
  alpha = 255;
  vi.stubGlobal('Worker', FakeWorker);
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext = () => ({ transferFromImageBitmap() {}, drawImage() {}, getImageData: () => ({ data: [0, 0, 0, 255, 0, 0, 0, alpha] }) });
      convertToBlob = async ({ type }: { type: string }) => {
        written.push(type);
        return new Blob(['here'], { type });
      };
    },
  );
  ({ encode } = await import('./encode.ts'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('with a worker', () => {
  it('hands every bitmap over, and gives each file to whoever asked for it', async () => {
    const [first, second] = [bitmap(10, 10), bitmap(20, 20)];
    const files = Promise.all([encode(first), encode(second)]);
    await settled();
    const [worker, ...others] = FakeWorker.all;
    expect(others).toEqual([]);
    // It is not there yet.
    expect(worker.asked).toEqual([]);
    worker.say({ key: 0, file: null });
    await settled();
    expect(worker.asked.map(({ question }) => question.bitmap)).toEqual([first, second]);
    // Copying the pixels would take long.
    expect(worker.asked.map(({ handedOver }) => handedOver)).toEqual([[first], [second]]);

    const [one, two] = worker.asked.map(({ question }) => question.key);
    worker.say({ key: two, file: new Blob(['two']) });
    worker.say({ key: one, file: new Blob(['one']) });
    expect(await Promise.all((await files).map((file) => file.text()))).toEqual(['one', 'two']);
    expect(written).toEqual([]);
  });

  it('says so when a file could not be written', async () => {
    const file = encode(bitmap(10, 10));
    const failed = expect(file).rejects.toThrow('No file');
    await settled();
    FakeWorker.all[0].say({ key: 0, file: null });
    await settled();
    FakeWorker.all[0].say({ key: FakeWorker.all[0].asked[0].question.key, file: null });
    await failed;
  });
});

describe('without a worker', () => {
  it.each([
    ['cannot be made', () => vi.stubGlobal('Worker', undefined)],
    ['does not start', () => void Promise.resolve().then(() => FakeWorker.all[0].break())],
    ['is late', () => {}],
  ])('writes the files here when it %s', async (_, prepare) => {
    prepare();
    const files = Promise.all([encode(bitmap(10, 10)), encode(bitmap(10, 10))]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await Promise.all((await files).map((file) => file.text()))).toEqual(['here', 'here']);
    expect(FakeWorker.all.length).toBeLessThanOrEqual(1);
  });

  it('writes large pictures without see-through parts as JPEG', async () => {
    vi.stubGlobal('Worker', undefined);
    await encode(bitmap(1000, 500));
    alpha = 254;
    await encode(bitmap(1000, 500));
    await encode(bitmap(100, 50));
    expect(written).toEqual(['image/jpeg', 'image/png', 'image/png']);
  });
});
