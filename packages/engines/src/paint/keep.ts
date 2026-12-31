// The finished sheet as a picture for the album: the paper, the scene on it, and the paint on top.
import { canvasPicture, svgPicture, type KeptPicture } from '@zero1/engine-sdk';
import type { PaperKind } from './logic.ts';

/** What to look for in the sheet that hangs in its frame. */
export interface SheetLook {
  paper: PaperKind;
  /** Only the round part of the paint can be seen. */
  isRound?: boolean;
}

function layPaper(ctx: CanvasRenderingContext2D, paper: PaperKind): void {
  const { width, height } = ctx.canvas;
  if (paper === 'night') {
    // The same sky as in paint.css.
    const sky = ctx.createRadialGradient(width * 0.34, height * 0.22, 0, width * 0.34, height * 0.22, Math.hypot(width * 0.66, height * 0.78));
    for (const [at, color] of [[0, '#34437f'], [0.62, '#1e2a5a'], [1, '#182148']] as const) sky.addColorStop(at, color);
    ctx.fillStyle = sky;
  } else ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
}

/** Fills the sheet and keeps its proportions, as `object-fit: cover` does. */
function laySheet(ctx: CanvasRenderingContext2D, scene: HTMLImageElement): void {
  const { width, height } = ctx.canvas;
  const { naturalWidth, naturalHeight } = scene;
  if (!naturalWidth || !naturalHeight) return;
  const scale = Math.max(width / naturalWidth, height / naturalHeight);
  const [w, h] = [naturalWidth * scale, naturalHeight * scale];
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(scene, (width - w) / 2, (height - h) / 2, w, h);
}

/** A painting, or the flowers of the wheels. */
export async function pictureOfPaint(sheet: Element, { paper, isRound }: SheetLook): Promise<KeptPicture> {
  const paint = sheet.querySelector('canvas')!;
  const canvas = document.createElement('canvas');
  canvas.width = paint.width;
  canvas.height = paint.height;
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  layPaper(ctx, paper);
  const scene = sheet.querySelector<HTMLImageElement>('.pt-scene img');
  if (scene) {
    await scene.decode().catch(() => {});
    laySheet(ctx, scene);
  }
  if (isRound) {
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, 2 * Math.PI);
    ctx.clip();
  }
  ctx.drawImage(paint, 0, 0);
  return canvasPicture(canvas);
}

/** A picture that was coloured in stays a drawing, sharp at every size. */
export const pictureOfDrawing = async (sheet: Element): Promise<KeptPicture> => svgPicture(sheet.querySelector<SVGSVGElement>('.pt-kept > svg')!);
