/**
 * Pictures as bitmaps of the right size.
 *
 * Chrome, Edge and everything built on them have two troubles with the pictures of a screen:
 *
 * 1. The graphics chip draws SVG pictures. For nearly every mix of gradient and clipping path
 *    it has to build a small program first, 10 to 60 ms each. A screen full of our pictures
 *    needs 150 to 300 of them, and until they are ready nothing moves: on an ordinary laptop
 *    the first visit froze for 5 to 15 seconds.
 * 2. For a picture that is shown smaller than it is, the chip mixes in smaller copies that it
 *    makes itself (mipmaps). On some chips such a copy is sometimes empty or full of old memory:
 *    the picture turns pale, or into coloured blocks. Seen in one of three visits on an Intel
 *    HD 530, with SVG, PNG and WebP alike.
 *
 * So each picture is drawn once, by the processor and in the background, at the size of its
 * place on the screen, and shown without such copies (see image.tsx). The chip needs a single
 * program for all bitmaps together. Other browsers get the files as they are.
 */

export interface Bitmap {
  url: string;
  /** Pixels per unit of the picture. 1 for the file of a photo. 0 for a file that the browser has to show in its own way: moving pictures, and whatever no bitmap could be made of. */
  scale: number;
}

const SVG = 'data:image/svg+xml';
/** The text of every drawing that was made in this app, by its address. */
const drawings = new Map<string, string>();
const urls = new Map<string, string>();

/** Turns a drawing into an address for `<Img>`. */
export function svgUrl(svg: string): string {
  let url = urls.get(svg);
  if (!url) {
    url = `${SVG},${encodeURIComponent(svg)}`;
    urls.set(svg, url);
    drawings.set(url, svg);
  }
  return url;
}

/** Whether this browser needs help with pictures, and has what it takes. */
export const needsBitmaps = (): boolean =>
  /Chrome\//.test(navigator.userAgent) && typeof createImageBitmap === 'function' && typeof OffscreenCanvas === 'function' && typeof ResizeObserver === 'function' && typeof IntersectionObserver === 'function';

/* ---------- sizes ---------- */

interface Size {
  width: number;
  height: number;
}

const ROOT = /<svg\b[^>]*>/;
const valueOf = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`).exec(tag)?.[1];

/** The natural size of a drawing. Without one it is as large as its view. */
export function sizeOf(svg: string): Size {
  const tag = ROOT.exec(svg)?.[0] ?? '';
  const [, , viewWidth, viewHeight] = (valueOf(tag, 'viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  // "100%" is no size.
  const number = (name: string) => (/^\s*[\d.]+\s*(px)?\s*$/.test(valueOf(tag, name) ?? '') ? Number.parseFloat(valueOf(tag, name)!) : 0);
  const [width, height] = [number('width'), number('height')];
  if (width > 0 && height > 0) return { width, height };
  if (viewWidth > 0 && viewHeight > 0) return { width: viewWidth, height: viewHeight };
  return { width: 300, height: 150 };
}

/** The same drawing with another natural size. That is the size at which browsers draw it. */
export function resized(svg: string, { width, height }: Size): string {
  const natural = sizeOf(svg);
  return svg.replace(ROOT, (tag) => {
    const bare = tag.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/g, '');
    const view = valueOf(tag, 'viewBox') ? '' : ` viewBox="0 0 ${natural.width} ${natural.height}"`;
    return bare.replace(/\s*(\/?>)$/, `${view} width="${width}" height="${height}"$1`);
  });
}

/** What `<img>` needs to show a bitmap. The density keeps the natural size of the picture. */
export const attributesOf = ({ url, scale }: Bitmap): { src?: string; srcSet?: string } => (scale === 0 || scale === 1 ? { src: url } : { srcSet: `${url} ${scale}x` });

/* ---------- photos ---------- */

/** Pictures that move by themselves must stay files: a bitmap would show their first moment for ever. */
export async function isMoving(file: Blob): Promise<boolean> {
  // One character per byte. Only those from 80 to 9F become others.
  const text = new TextDecoder('latin1').decode(await file.slice(0, 1_000_000).arrayBuffer());
  if (text.startsWith('GIF8')) return text.split('\x21\xF9\x04').length > 2;
  if (text.startsWith('RIFF') && text.startsWith('WEBPVP8X', 8)) return (text.charCodeAt(20) & 2) !== 0;
  return text.startsWith('PNG', 1) && text.slice(0, Math.max(0, text.indexOf('IDAT'))).includes('acTL');
}

/* ---------- what is known about a picture ---------- */

/** A bitmap in the making. */
interface Job {
  scale: number;
  /** The elements that will show it. */
  waiting: Set<() => void>;
}

/** The text of a drawing, or the file of a photo. */
type Source = string | Blob;

interface Original {
  url: string;
  /** Null until its source has been read. */
  natural: Size | null;
  /** Kept until the first bitmap is there. The drawings of this app keep theirs. */
  source: Source | null;
  /** The file, when it may be shown itself. */
  file: Bitmap | null;
  /** From small to large. A bitmap has 10 to 300 KB, so it can stay for as long as the app is open. */
  bitmaps: Bitmap[];
  /** The elements that wait for its size. */
  waiting: Set<() => void>;
  isBeingRead: boolean;
  jobs: Job[];
}
const originals = new Map<string, Original>();

function originalOf(url: string): Original {
  let original = originals.get(url);
  if (!original) {
    const source = drawings.get(url) ?? null;
    original = { url, source, natural: source === null ? null : sizeOf(source), file: null, bitmaps: [], waiting: new Set(), isBeingRead: false, jobs: [] };
    originals.set(url, original);
  }
  return original;
}

/** An empty picture that takes the same room as the real one. It stands in until the bitmap is there. */
export function emptyLike(url: string): string {
  const { width, height } = originalOf(url).natural ?? { width: 1, height: 1 };
  return `${SVG},%3Csvg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'/%3E`;
}

/** Does a few things at a time, in the order in which they were asked for. `start` returns null when nobody needs it any more. */
function createQueue(lanes: () => number): (start: () => Promise<void> | null) => void {
  const line: (() => Promise<void> | null)[] = [];
  let busy = 0;
  const next = () => {
    while (busy < lanes() && line.length > 0) {
      const work = line.shift()!();
      if (!work) continue;
      busy++;
      void work.finally(() => {
        busy--;
        next();
      });
    }
  };
  return (start) => {
    line.push(start);
    next();
  };
}

/** Asking for a file costs the main thread a moment, so a list with 300 pictures does not ask for all of them at once. */
const inReadingQueue = createQueue(() => 4);
const inDrawingQueue = createQueue(() => Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)));

async function read(url: string): Promise<Source> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`The picture could not be read: ${answer.status}`);
  const file = await answer.blob();
  return file.type.startsWith('image/svg') ? file.text() : file;
}

/** What has to be known before a picture can be made for a place. */
async function getToKnow(original: Original): Promise<void> {
  const source = (original.source = await read(original.url));
  if (typeof source === 'string') {
    original.natural = sizeOf(source);
  } else if (await isMoving(source)) {
    showAsItIs(original);
  } else {
    const bitmap = await createImageBitmap(source);
    original.natural = { width: bitmap.width, height: bitmap.height };
    original.file = { url: original.url, scale: 1 };
    bitmap.close();
  }
}

/** Finds out the size of a picture for an element that waits for it. */
function learnSize(original: Original, tell: () => void): void {
  original.waiting.add(tell);
  if (original.isBeingRead) return;
  original.isBeingRead = true;
  inReadingQueue(() => {
    if (original.waiting.size === 0) {
      original.isBeingRead = false;
      return null;
    }
    return getToKnow(original)
      .catch((error: unknown) => giveUp(original, error))
      .then(() => {
        original.isBeingRead = false;
        // A copy, because those who hear it may ask for more.
        const all = [...original.waiting];
        original.waiting.clear();
        for (const one of all) one();
      });
  });
}

function showAsItIs(original: Original): void {
  original.natural ??= { width: 1, height: 1 };
  original.file = { url: original.url, scale: 0 };
}

/** If the file is broken, `<img>` finds out as well and says so. */
function giveUp(original: Original, error: unknown): void {
  console.warn('A picture is shown as it is, because no bitmap could be made.', error);
  showAsItIs(original);
}

/* ---------- drawing ---------- */

/** The longest side in pixels. Sceneries on very large boards are drawn a little softer. */
const LONGEST = 2560;
/** From this many pixels on it is worth to look whether a picture has see-through parts. */
const LARGE = 120_000;
/** A bitmap may be this much larger than wished before a new one is made. */
const ROOMY = 1.35;
/** On coarse screens, small pictures get more pixels than they cover. So they stay crisp when they float or lean. */
const CRISP = 1.9;
const CRISP_UP_TO = 900;

/** Drawing and shrinking happen outside of the main thread, and without the graphics chip. */
async function draw(source: Source, { width, height }: Size): Promise<ImageBitmap> {
  if (typeof source !== 'string') return createImageBitmap(source, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' });
  const image = new Image();
  const address = URL.createObjectURL(new Blob([resized(source, { width, height })], { type: 'image/svg+xml' }));
  try {
    image.src = address;
    await image.decode();
    return await createImageBitmap(image);
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** The quickest formats, because nobody stores these files: WebP is smaller, but takes 5 to 10 times as long as PNG, and 25 times as long as JPEG. */
function save(bitmap: ImageBitmap): Promise<Blob> {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const type = bitmap.width * bitmap.height > LARGE && isOpaque(bitmap) ? 'image/jpeg' : 'image/png';
  canvas.getContext('bitmaprenderer')!.transferFromImageBitmap(bitmap);
  return canvas.convertToBlob({ type, quality: 0.92 });
}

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

/** Asks for a bitmap. Returns a function for elements that no longer need it: nothing is drawn for pictures that have left the screen. */
function order(original: Original, natural: Size, need: Need, tell: () => void): () => void {
  // Somebody may be waiting already for one that does as well.
  let job = original.jobs.find(({ scale }) => scale >= need.least && scale <= need.ideal * ROOMY);
  if (!job) {
    const size = { width: Math.max(1, Math.round(natural.width * need.ideal)), height: Math.max(1, Math.round(natural.height * need.ideal)) };
    const { waiting, scale } = (job = { scale: size.width / natural.width, waiting: new Set([tell]) } as Job);
    const isDone = () => (original.jobs = original.jobs.filter((one) => one.waiting !== waiting));
    original.jobs.push(job);
    inDrawingQueue(() => {
      if (waiting.size === 0) {
        isDone();
        return null;
      }
      return (original.source === null ? read(original.url) : Promise.resolve(original.source))
        .then((source) => draw(source, size))
        .then(save)
        .then(
          (blob) => {
            original.bitmaps = [...original.bitmaps, { url: URL.createObjectURL(blob), scale }].sort((a, b) => a.scale - b.scale);
            if (!drawings.has(original.url)) original.source = null;
          },
          (error: unknown) => giveUp(original, error),
        )
        .then(() => {
          isDone();
          // A copy, as above.
          for (const one of Array.from(waiting)) one();
        });
    });
  }
  const { waiting } = job;
  waiting.add(tell);
  return () => waiting.delete(tell);
}

/* ---------- following an element ---------- */

interface Need {
  /** Pixels per unit of the picture that look good. */
  least: number;
  /** What is drawn when there is nothing yet. */
  ideal: number;
  /** Places that are printed or enlarged later ask for more: `--z1-detail: 3`. Their pictures are drawn at once, wherever they are. */
  detail: number;
}

function needOf(element: HTMLElement, natural: Size | null): Need {
  const style = getComputedStyle(element);
  const detail = Number.parseFloat(style.getPropertyValue('--z1-detail')) || 1;
  const { offsetWidth: width, offsetHeight: height } = element;
  if (!natural || !width || !height) return { least: 0, ideal: 0, detail };
  const sides = [width / natural.width, height / natural.height];
  const fit = /contain|scale-down/.test(style.objectFit) ? Math.min(...sides) : Math.max(...sides);
  const longest = Math.max(natural.width, natural.height);
  const density = devicePixelRatio * detail;
  const covered = longest * fit * density;
  const crisp = density < 1.5 ? Math.max(1, Math.min(CRISP, CRISP_UP_TO / covered)) : 1;
  // Exactly as many pixels as there are: one more or less, and every line of a landscape would get softer.
  const scaleFor = (pixels: number) => Math.min(LONGEST, Math.max(16, Math.round(pixels))) / longest;
  return { least: scaleFor(covered * Math.min(crisp, 1.2)) * 0.98, ideal: scaleFor(covered * crisp), detail };
}

/** The best bitmap there is, and whether it is good enough. */
function bestOf({ file, bitmaps }: Original, { least, ideal }: Need): { bitmap: Bitmap | undefined; isEnough: boolean } {
  // The file of a photo will do unless it is much larger than its place. Nothing gets better by enlarging it.
  if (file && (file.scale === 0 || ideal * ROOMY >= 1)) return { bitmap: file, isEnough: true };
  const larger = bitmaps.find((one) => one.scale >= least);
  return { bitmap: larger ?? bitmaps.at(-1), isEnough: larger !== undefined && larger.scale <= ideal * ROOMY };
}

interface Follower {
  measure(): void;
  /** It can be seen, or will be soon. */
  isNear: boolean;
}
const followers = new Map<Element, Follower>();
let sizes: ResizeObserver | undefined;
let places: IntersectionObserver | undefined;

function watch(element: Element, follower: Follower): () => void {
  if (!sizes) {
    sizes = new ResizeObserver((entries) => entries.forEach(({ target }) => followers.get(target)?.measure()));
    places = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const one = followers.get(target);
          if (!one || one.isNear === isIntersecting) continue;
          one.isNear = isIntersecting;
          if (isIntersecting) one.measure();
        }
      },
      // Most of a screen ahead, also in lists that scroll by themselves.
      { rootMargin: '600px', scrollMargin: '600px' },
    );
    let density = devicePixelRatio;
    // Zooming in, or moving the window to a finer screen: the same size needs more pixels.
    addEventListener('resize', () => {
      if (density === devicePixelRatio) return;
      density = devicePixelRatio;
      for (const one of followers.values()) one.measure();
    });
  }
  followers.set(element, follower);
  sizes.observe(element);
  places!.observe(element);
  return () => {
    followers.delete(element);
    sizes!.unobserve(element);
    places!.unobserve(element);
  };
}

/**
 * Keeps the right bitmap in an element, whatever size it gets. What is known already is
 * shown at once, before the browser paints, so nothing flashes when a picture moves.
 * While a bitmap is being made, the element is marked with `data-drawing`: tools that take
 * pictures of the screen wait for it.
 */
export function followBitmap(element: HTMLImageElement, url: string, show: (bitmap: Bitmap) => void): () => void {
  const original = originalOf(url);
  let isGone = false;
  let shown: Bitmap | undefined;
  let timer = 0;
  let forget = () => {};
  const wait = (stop: () => void) => {
    element.dataset.drawing = '';
    forget = stop;
  };

  const follower: Follower = {
    isNear: false,
    measure() {
      if (isGone) return;
      const need = needOf(element, original.natural);
      const { bitmap, isEnough } = need.least > 0 || original.file?.scale === 0 ? bestOf(original, need) : { bitmap: undefined, isEnough: false };
      if (bitmap && bitmap !== shown) {
        shown = bitmap;
        show(bitmap);
      }
      clearTimeout(timer);
      forget();
      forget = () => {};
      delete element.dataset.drawing;
      if (isEnough || (!follower.isNear && need.detail === 1)) return;
      if (!original.natural) {
        learnSize(original, follower.measure);
        wait(() => original.waiting.delete(follower.measure));
      } else if (need.ideal > 0) {
        const { natural } = original;
        const start = () => wait(order(original, natural, need, follower.measure));
        // While a window is being resized, the picture that is there will do.
        if (shown) timer = window.setTimeout(start, 150);
        else start();
      }
    },
  };

  const stop = watch(element, follower);
  follower.measure();
  return () => {
    isGone = true;
    clearTimeout(timer);
    forget();
    stop();
  };
}
