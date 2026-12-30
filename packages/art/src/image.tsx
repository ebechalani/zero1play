import { useLayoutEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import { attributesOf, emptyLike, followBitmap, isOnItsWay, needsBitmaps, svgUrl, type Bitmap } from './bitmap.ts';

export { svgUrl };

export interface ImgProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> {
  src: string;
}

/**
 * An `<img>` for every picture of the app, drawing or photo. Where the browser would be slow
 * with it or spoil it, it shows a bitmap of the right size: see bitmap.ts. `onLoad` comes
 * when the picture can really be seen.
 */
export function Img(props: ImgProps) {
  return needsBitmaps() ? <BitmapImg draggable={false} {...props} /> : <img draggable={false} {...props} />;
}

/** Chrome's word for "without mipmaps". What is shown is never much larger than its place, so nothing flickers. */
const PLAIN = { imageRendering: '-webkit-optimize-contrast' } as const;

function BitmapImg({ src, onLoad, style, ...rest }: ImgProps) {
  const ref = useRef<HTMLImageElement>(null);
  const isShown = useRef(false);
  const [bitmap, setBitmap] = useState<Bitmap | null>(null);
  useLayoutEffect(() => {
    const image = ref.current!;
    const since = performance.now();
    return followBitmap(image, src, (next) => {
      // Whatever kept people waiting comes in gently. A picture that takes the place of another one does not.
      const isCalm = document.documentElement.dataset.motion === 'reduced';
      if (!isShown.current && !isCalm && performance.now() - since > 100) image.animate?.([{ opacity: 0 }, {}], { duration: 240, easing: 'ease-out' });
      isShown.current = true;
      setBitmap(next);
    });
  }, [src]);
  return (
    <img
      decoding="sync"
      {...rest}
      ref={ref}
      style={bitmap && bitmap.scale > 0 ? { ...PLAIN, ...style } : style}
      {...(bitmap ? attributesOf(bitmap) : { src: emptyLike(src) })}
      onLoad={(event) => bitmap && onLoad?.(event)}
    />
  );
}

/** Longer than this nobody waits for a picture, whatever is wrong with it. */
const PATIENCE_MS = 10_000;

/**
 * Waits until every picture inside of an element is there. Without that, whoever prints or saves the
 * element right after it opened gets holes. The element needs `--z1-detail`, or pictures far below are not made.
 */
export async function picturesIn(element: HTMLElement): Promise<void> {
  const images = () => [...element.querySelectorAll('img')];
  const end = performance.now() + PATIENCE_MS;
  while (images().some(isOnItsWay) && performance.now() < end) await new Promise((done) => setTimeout(done, 40));
  await Promise.all(images().map((image) => image.decode().catch(() => {})));
}

export interface DrawingProps extends Omit<ImgProps, 'src' | 'alt'> {
  svg: string;
  /** Leave empty for decoration. */
  alt?: string;
}

/** Shows a drawing made with the kit. */
export function Drawing({ svg, alt = '', ...rest }: DrawingProps) {
  return <Img src={svgUrl(svg)} alt={alt} {...rest} />;
}
