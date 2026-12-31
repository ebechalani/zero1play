// Turns what somebody has painted into a picture for the album: see `StageApi.keep`.
import { toBytes, type KeptPicture } from '@zero1/core';

const QUALITY = 0.92;
/** Browsers that cannot write WebP write files that are ten times as large. Theirs are made a little smaller. */
const MOST_PIXELS_AS_PNG = 1_200_000;

const encoded = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The painting could not be made into a file.'))), 'image/webp', QUALITY),
  );

/** A painting with everything that belongs to it, its paper as well. */
export async function canvasPicture(canvas: HTMLCanvasElement): Promise<KeptPicture> {
  let source = canvas;
  let file = await encoded(canvas);
  const scale = Math.sqrt(MOST_PIXELS_AS_PNG / (canvas.width * canvas.height));
  if (file.type !== 'image/webp' && scale < 1) {
    source = document.createElement('canvas');
    source.width = Math.round(canvas.width * scale);
    source.height = Math.round(canvas.height * scale);
    const ctx = source.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, source.width, source.height);
    file = await encoded(source);
  }
  const { width, height } = source;
  return { bytes: toBytes(await file.arrayBuffer()), mime: file.type === 'image/webp' ? 'image/webp' : 'image/png', width, height };
}

/** A drawing as a file of its own. It has a view box, and nothing in it needs a style sheet or anything else of the page. */
export function svgPicture(svg: SVGSVGElement): KeptPicture {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const [, , width, height] = copy.getAttribute('viewBox')!.split(' ').map(Number);
  for (const name of ['class', 'style', 'aria-hidden']) copy.removeAttribute(name);
  copy.setAttribute('width', `${width}`);
  copy.setAttribute('height', `${height}`);
  // It brings the namespace along, without which a file is no picture.
  const text = new XMLSerializer().serializeToString(copy);
  return { bytes: toBytes(new TextEncoder().encode(text)), mime: 'image/svg+xml', width, height };
}
