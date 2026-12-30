// @vitest-environment happy-dom
import { act, type CSSProperties } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as BitmapModule from './bitmap.ts';
import type * as ImageModule from './image.tsx';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const drawing = (body: string, root = 'viewBox="0 0 200 100" width="200" height="100"') => `<svg xmlns="http://www.w3.org/2000/svg" ${root}>${body}</svg>`;

/** A photo of this size, for the browser below. */
const photo = (size: string, start = '') => new Blob([start, `photo ${size}`], { type: 'image/webp' });
const bytes = (text: string) => Uint8Array.from(text, (character) => character.charCodeAt(0));

/** The parts of a browser that happy-dom does not have. Bitmaps are made when a test says so. */
class Browser {
  /** The size of every bitmap that was asked for, in order. */
  drawn: string[] = [];
  read: string[] = [];
  private open: { finish(): void; fail(): void }[] = [];
  private seen = new Map<Element, IntersectionObserverCallback>();
  private sized = new Map<Element, ResizeObserverCallback>();
  files = new Map<string, Blob>();

  constructor(agent: string) {
    const { seen, sized, files, read } = this;
    const draw = (size: string) => this.draw(size);
    let count = 0;
    vi.stubGlobal('navigator', { ...navigator, userAgent: agent, hardwareConcurrency: 8 });
    vi.stubGlobal('devicePixelRatio', 1);
    const blobs = new Map<string, Blob>();
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      const url = `blob:${++count}`;
      blobs.set(url, blob as Blob);
      return url;
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        async decode() {
          const [, width, height] = /width="([\d.]+)" height="([\d.]+)"/.exec(await blobs.get(this.src)!.text())!;
          await draw(`${width}x${height}`);
        }
      },
    );
    vi.stubGlobal('createImageBitmap', async (source: unknown, { resizeWidth = 0, resizeHeight = 0 } = {}) => {
      if (!(source instanceof Blob)) return { width: 10, height: 10 };
      const [, width, height] = /photo (\d+)x(\d+)/.exec(await source.text())!;
      if (resizeWidth) await draw(`${resizeWidth}x${resizeHeight}`);
      return { width: resizeWidth || Number(width), height: resizeHeight || Number(height), close() {} };
    });
    vi.stubGlobal(
      'OffscreenCanvas',
      class {
        getContext = () => ({ transferFromImageBitmap() {} });
        convertToBlob = async ({ type }: { type: string }) => new Blob(['bitmap'], { type });
      },
    );
    vi.stubGlobal('fetch', async (url: string) => {
      read.push(url);
      const file = files.get(url);
      return new Response(file ?? '', { status: file ? 200 : 404 });
    });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        tell: IntersectionObserverCallback;
        constructor(tell: IntersectionObserverCallback) {
          this.tell = tell;
        }
        observe = (element: Element) => seen.set(element, this.tell);
        unobserve = (element: Element) => seen.delete(element);
      },
    );
    vi.stubGlobal(
      'ResizeObserver',
      class {
        tell: ResizeObserverCallback;
        constructor(tell: ResizeObserverCallback) {
          this.tell = tell;
        }
        observe = (element: Element) => sized.set(element, this.tell);
        unobserve = (element: Element) => sized.delete(element);
      },
    );
  }
  private async draw(size: string) {
    this.drawn.push(size);
    await new Promise<void>((finish, fail) => this.open.push({ finish, fail: () => fail(new Error('broken')) }));
  }
  /** Elements come into view, or leave it. */
  async see(elements: Iterable<Element>, isIntersecting = true) {
    await act(async () => {
      for (const target of elements) this.seen.get(target)?.([{ target, isIntersecting } as unknown as IntersectionObserverEntry], undefined as never);
    });
  }
  async resize(element: HTMLElement, width: number, height: number) {
    place(element, width, height);
    await act(async () => this.sized.get(element)?.([{ target: element } as unknown as ResizeObserverEntry], undefined as never));
  }
  async finish(how: 'finish' | 'fail' = 'finish') {
    await act(async () => {
      for (const one of this.open.splice(0)) one[how]();
      await settled();
    });
  }
  get isEmpty() {
    return this.seen.size === 0 && this.sized.size === 0;
  }
}
/** Every promise that is on its way has arrived. */
const settled = () => new Promise((done) => setTimeout(done, 0));

const sizes = new WeakMap<Element, [number, number]>();
const place = (element: Element, width: number, height: number) => sizes.set(element, [width, height]);

let bitmaps: typeof BitmapModule;
let images: typeof ImageModule;
let root: Root;
let host: HTMLElement;
/** Every element gets this size unless a test says otherwise. */
let usual: [number, number];

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // The module remembers every drawing. Each test starts with an empty one.
  vi.resetModules();
  usual = [100, 50];
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return (sizes.get(this) ?? usual)[0];
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return (sizes.get(this) ?? usual)[1];
  });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const load = async () => {
  bitmaps = await import('./bitmap.ts');
  images = await import('./image.tsx');
};
const show = (node: React.ReactNode) =>
  act(async () => {
    root.render(node);
    await settled();
  });
const shown = () => [...host.querySelectorAll('img')];

describe('sizes', () => {
  beforeEach(load);

  it('finds the natural size of a drawing', () => {
    expect(bitmaps.sizeOf(drawing(''))).toEqual({ width: 200, height: 100 });
    expect(bitmaps.sizeOf(drawing('', 'viewBox="0 0 64 48"'))).toEqual({ width: 64, height: 48 });
    expect(bitmaps.sizeOf(drawing('', 'viewBox="-10,-10,64,48" width="100%" height="100%"'))).toEqual({ width: 64, height: 48 });
    expect(bitmaps.sizeOf(drawing('', "width='30px' height='20px'"))).toEqual({ width: 30, height: 20 });
    expect(bitmaps.sizeOf(drawing('', ''))).toEqual({ width: 300, height: 150 });
  });

  it('gives a drawing another size and leaves its parts alone', () => {
    const inside = '<rect width="10" height="10" stroke-width="2"/>';
    expect(bitmaps.resized(drawing(inside), { width: 50, height: 25 })).toBe(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="50" height="25">${inside}</svg>`);
    // Without a view, the old size becomes the view. Otherwise the parts would keep their size.
    expect(bitmaps.resized(drawing(inside, 'width="200" height="100"'), { width: 50, height: 25 })).toContain('viewBox="0 0 200 100" width="50" height="25">');
    expect(bitmaps.resized('<svg width="8" height="8"/>', { width: 4, height: 4 })).toBe('<svg viewBox="0 0 8 8" width="4" height="4"/>');
  });
});

describe('in browsers that draw well', () => {
  it('shows the drawing itself', async () => {
    new Browser(SAFARI);
    await load();
    await show(<images.Drawing svg={drawing('<path/>')} alt="A path" />);
    const [image] = shown();
    expect(image.getAttribute('src')).toBe(bitmaps.svgUrl(drawing('<path/>')));
    expect(image.alt).toBe('A path');
    expect(image.getAttribute('draggable')).toBe('false');
  });
});

describe('in Chrome', () => {
  let browser: Browser;
  beforeEach(async () => {
    browser = new Browser(CHROME);
    await load();
  });

  it('keeps the room free, draws once and shows the bitmap in all places of about that size', async () => {
    const onLoad = vi.fn();
    const svg = drawing('<path/>');
    await show([1, 2, 3].map((key) => <images.Drawing key={key} svg={svg} onLoad={onLoad} />));
    expect(shown().map((image) => image.getAttribute('src'))).toEqual(Array(3).fill(expect.stringContaining("width='200' height='100'")));
    shown()[0].dispatchEvent(new Event('load'));
    expect(onLoad).not.toHaveBeenCalled();

    // Nothing happens for pictures far away.
    expect(browser.drawn).toEqual([]);
    // Somewhat larger. The same bitmap will do.
    place(shown()[2], 110, 55);
    await browser.see(shown());
    // Small pictures get more pixels than they cover.
    expect(browser.drawn).toEqual(['190x95']);
    expect(shown().every((image) => 'drawing' in image.dataset)).toBe(true);
    await browser.finish();
    const [first, ...others] = shown();
    expect(first.getAttribute('srcset')).toMatch(/^blob:\d+ 0\.95x$/);
    expect(first.hasAttribute('src')).toBe(false);
    // The graphics chip must not mix in smaller copies of its own.
    expect(first.style.imageRendering).toBe('-webkit-optimize-contrast');
    expect(others.map((image) => image.getAttribute('srcset'))).toEqual(Array(2).fill(first.getAttribute('srcset')));
    expect(shown().some((image) => 'drawing' in image.dataset)).toBe(false);
    first.dispatchEvent(new Event('load'));
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('shows a known bitmap at once, even before anybody looks', async () => {
    const svg = drawing('<circle/>');
    await show(<images.Drawing key="one" svg={svg} />);
    await browser.see(shown());
    await browser.finish();
    const known = shown()[0].getAttribute('srcset');
    usual = [130, 65];
    await show(<images.Drawing key="two" svg={svg} />);
    expect(shown()[0].getAttribute('srcset')).toBe(known);
    expect(browser.drawn).toHaveLength(1);
  });

  it('draws again when a picture grows, and keeps the old one until then', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const svg = drawing('<ellipse/>');
      act(() => root.render(<images.Drawing svg={svg} />));
      const [image] = shown();
      const flush = () => act(async () => vi.advanceTimersByTimeAsync(1));
      await browser.see([image]);
      const done = browser.finish();
      await vi.advanceTimersByTimeAsync(1);
      await done;
      await flush();
      const small = image.getAttribute('srcset');
      expect(small).toContain('blob:');
      for (const width of [300, 500, 700]) await browser.resize(image, width, width / 2);
      expect(browser.drawn).toEqual(['190x95']);
      expect(image.getAttribute('srcset')).toBe(small);
      await act(async () => vi.advanceTimersByTimeAsync(160));
      // Only the last size, and large pictures get fewer extra pixels.
      expect(browser.drawn).toEqual(['190x95', '900x450']);
      expect(image.getAttribute('srcset')).toBe(small);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reads a file once, however often it is shown', async () => {
    browser.files.set('/cow.svg', new Blob([drawing('<g/>')], { type: 'image/svg+xml' }));
    await show([1, 2, 3, 4].map((key) => <images.Img key={key} src="/cow.svg" alt="" />));
    expect(browser.read).toEqual([]);
    await browser.see(shown());
    // The first report of the sizes comes while the file is on its way.
    for (const image of shown()) await browser.resize(image, 100, 50);
    await browser.finish();
    expect(browser.read).toEqual(['/cow.svg']);
    expect(browser.drawn).toEqual(['190x95']);
    expect(shown().every((image) => image.getAttribute('srcset')?.startsWith('blob:'))).toBe(true);
  });

  it('draws nothing for pictures that have left', async () => {
    browser.files.set('/gone.svg', new Blob([drawing('<g/>')], { type: 'image/svg+xml' }));
    // Six at once: some have to wait until there is room.
    const many = Array.from({ length: 6 }, (_, i) => drawing(`<g id="${i}"/>`));
    await show([...many.map((svg) => <images.Drawing key={svg} svg={svg} />), <images.Img key="file" src="/gone.svg" alt="" />]);
    await browser.see(shown());
    expect(browser.drawn).toHaveLength(4);
    await show(null);
    await browser.finish();
    await browser.finish();
    expect(browser.drawn).toHaveLength(4);
    expect(browser.isEmpty).toBe(true);

    // They can come back later.
    await show(<images.Drawing svg={many[5]} />);
    await browser.see(shown());
    await browser.finish();
    expect(shown()[0].getAttribute('srcset')).toContain('blob:');
  });

  it('shows the drawing itself when no bitmap can be made', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const svg = drawing('<image/>');
    await show(<images.Drawing svg={svg} />);
    await browser.see(shown());
    await browser.finish('fail');
    expect(shown()[0].getAttribute('src')).toBe(bitmaps.svgUrl(svg));
    expect(shown()[0].hasAttribute('srcset')).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('lets the element report a file that is missing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onError = vi.fn();
    await show(<images.Img src="/missing.svg" alt="" onError={onError} />);
    await browser.see(shown());
    await show(<images.Img src="/missing.svg" alt="" onError={onError} />);
    expect(shown()[0].getAttribute('src')).toBe('/missing.svg');
    act(() => void shown()[0].dispatchEvent(new Event('error')));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('draws at once and finer where a picture is printed', async () => {
    await show(<images.Drawing svg={drawing('<text/>')} style={{ '--z1-detail': 3 } as CSSProperties} />);
    expect(browser.drawn).toEqual(['300x150']);
  });

  it('knows when all pictures of a page are there', async () => {
    const decode = vi.fn(async () => {});
    HTMLImageElement.prototype.decode = decode;
    const fine = { '--z1-detail': 3 } as CSSProperties;
    await show(['a', 'b'].map((id) => <images.Drawing key={id} svg={drawing(`<path id="${id}"/>`)} style={fine} />));
    let isReady = false;
    const ready = images.picturesIn(host).then(() => (isReady = true));
    await act(() => new Promise((done) => setTimeout(done, 100)));
    expect(isReady).toBe(false);
    expect(decode).not.toHaveBeenCalled();
    await browser.finish();
    await ready;
    expect(shown().every((image) => image.getAttribute('srcset')?.startsWith('blob:'))).toBe(true);
    expect(decode).toHaveBeenCalledTimes(2);
  });

  describe('photos', () => {
    const showPhoto = async (file: Blob) => {
      browser.files.set('/photo', file);
      await show(<images.Img src="/photo" alt="" style={{ opacity: 0.5 }} />);
      await browser.see(shown());
      await act(settled);
      return shown()[0];
    };

    it('shows the file when it is about as large as its place', async () => {
      const image = await showPhoto(photo('240x120'));
      expect(image.getAttribute('src')).toBe('/photo');
      expect(image.hasAttribute('srcset')).toBe(false);
      expect(image.style.imageRendering).toBe('-webkit-optimize-contrast');
      expect(image.style.opacity).toBe('0.5');
      // Larger than the file: a bitmap would not be any better.
      await browser.resize(image, 800, 400);
      expect(browser.drawn).toEqual([]);
      expect('drawing' in image.dataset).toBe(false);
    });

    it('shrinks a file that is much larger', async () => {
      const image = await showPhoto(photo('1000x500'));
      // The large file is not shown in the meantime.
      expect(image.getAttribute('src')).toContain('data:image/svg+xml');
      expect(browser.drawn).toEqual(['190x95']);
      await browser.finish();
      // It keeps the natural size of the photo.
      expect(image.getAttribute('srcset')).toMatch(/^blob:\d+ 0\.19x$/);
    });

    it.each([
      ['a GIF', '\x21\xF9\x04.\x21\xF9\x04', 'GIF89a', true],
      ['a GIF with a single picture', '\x21\xF9\x04.', 'GIF89a', false],
      ['a WebP', '\x02', 'RIFF....WEBPVP8X....', true],
      ['a still WebP', '\x10', 'RIFF....WEBPVP8X....', false],
      ['a PNG', 'IHDR acTL IDAT', '\x89PNG', true],
      ['a still PNG', 'IHDR IDAT acTL', '\x89PNG', false],
    ])('knows whether %s moves', async (_, body, start, moves) => {
      expect(await bitmaps.isMoving(new Blob([bytes(start + body)]))).toBe(moves);
    });

    it('never turns a moving picture into a still one', async () => {
      const image = await showPhoto(new Blob([bytes('GIF89a\x21\xF9\x04.\x21\xF9\x04'), 'photo 1000x500'], { type: 'image/gif' }));
      expect(image.getAttribute('src')).toBe('/photo');
      expect(image.style.imageRendering).toBe('');
      expect(browser.drawn).toEqual([]);
    });
  });
});
