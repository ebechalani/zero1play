/**
 * Bitmaps as files, which is what `<img>` can show.
 *
 * On the main thread, Chrome writes a PNG or JPEG only in quiet moments. While a screen opens on
 * a slow computer there are none, and each picture waited up to a second for its turn. A worker
 * writes them at once and leaves the main thread alone. Where no worker can be used, the same
 * work is done right here.
 */

export interface Question {
  key: number;
  bitmap: ImageBitmap;
}
/** No file: it could not be written. Key 0 is no answer: the worker is there. */
export interface Answer {
  key: number;
  file: Blob | null;
}

/** From this many pixels on it is worth to look whether a picture has see-through parts. */
const LARGE = 120_000;
/** So long a worker may take to start. Then the pictures no longer wait for it. */
const PATIENCE_MS = 2000;

type Write = (bitmap: ImageBitmap) => Promise<Blob>;

/** The quickest formats, because nobody stores these files: WebP is smaller, but takes 5 to 10 times as long as PNG, and 25 times as long as JPEG. */
export const write: Write = (bitmap) => {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const type = bitmap.width * bitmap.height > LARGE && isOpaque(bitmap) ? 'image/jpeg' : 'image/png';
  canvas.getContext('bitmaprenderer')!.transferFromImageBitmap(bitmap);
  return canvas.convertToBlob({ type, quality: 0.92 });
};

function isOpaque(bitmap: ImageBitmap): boolean {
  const [width, height] = [32, 18];
  const look = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  if (!look) return false;
  // Looks at all pixels, not only at a few.
  look.imageSmoothingQuality = 'medium';
  look.drawImage(bitmap, 0, 0, width, height);
  const { data } = look.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return false;
  return true;
}

let writer: Promise<Write> | undefined;
/** Turns a bitmap into a file. The bitmap is used up. */
export const encode: Write = async (bitmap) => (await (writer ??= startWorker().catch(() => write)))(bitmap);

function startWorker(): Promise<Write> {
  return new Promise((resolve, reject) => {
    // Vite finds the worker by this exact expression.
    const worker = new Worker(new URL('./encode.worker.ts', import.meta.url), { type: 'module' });
    const waiting = new Map<number, (file: Blob | null) => void>();
    let keys = 0;
    const ask: Write = (bitmap) =>
      new Promise((done, fail) => {
        waiting.set(++keys, (file) => (file ? done(file) : fail(new Error('No file could be written.'))));
        worker.postMessage({ key: keys, bitmap } satisfies Question, [bitmap]);
      });
    worker.addEventListener('message', ({ data: { key, file } }: MessageEvent<Answer>) => {
      if (key === 0) resolve(ask);
      waiting.get(key)?.(file);
      waiting.delete(key);
    });
    worker.addEventListener('error', (event) => {
      event.preventDefault();
      reject(new Error('The worker for pictures did not start.'));
    });
    setTimeout(() => reject(new Error('The worker for pictures is late.')), PATIENCE_MS);
  });
}
