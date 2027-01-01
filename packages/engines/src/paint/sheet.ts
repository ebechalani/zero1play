// The sheet of paper: what is painted on it, and what it looked like before.
import type { Box } from './fill.ts';
import type { Point } from './line.ts';

/** A school tablet has little memory. The sheet, its copy and its preview stay below 27 MB, the older pieces below 32 MB. */
const MOST_PIXELS = 2_200_000;
const UNDO_BYTES = 32_000_000;
/** A window that grows less than this keeps the sheet as it is. Redrawing it often would make it soft. */
const GROWS = 1.2;

export interface Step {
  bytes: number;
}

/** What can be taken back. The oldest steps make room for new ones. */
export function keepWithin<S extends Step>(steps: S[], bytes: number): { kept: S[]; dropped: S[] } {
  let sum = 0;
  let first = steps.length;
  // The last step can always be taken back, however large it is.
  while (first > 0 && (first === steps.length || sum + steps[first - 1].bytes <= bytes)) sum += steps[--first].bytes;
  return { kept: steps.slice(first), dropped: steps.slice(0, first) };
}

/** Pixels of the canvas for a place on the screen. */
export function pixelsFor(width: number, height: number, density: number): { width: number; height: number } {
  const scale = Math.min(density, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

interface Patch extends Step {
  box: Box;
  /** This piece of the sheet, as it was. */
  before: HTMLCanvasElement;
  wasBlank: boolean;
}

function newCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')!];
}
/** Safari keeps the memory of a canvas for a while unless it is made small. */
const forget = (canvas: HTMLCanvasElement) => {
  canvas.width = canvas.height = 0;
};

function copy(from: HTMLCanvasElement, to: CanvasRenderingContext2D, { x, y, width, height }: Box): void {
  to.clearRect(x, y, width, height);
  to.drawImage(from, x, y, width, height, x, y, width, height);
}

export class Sheet {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  isBlank = true;
  private saved: HTMLCanvasElement;
  private savedCtx: CanvasRenderingContext2D;
  private patches: Patch[] = [];
  private touched: { left: number; top: number; right: number; bottom: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    [this.saved, this.savedCtx] = newCanvas(1, 1);
  }

  get middle(): Point {
    return { x: this.canvas.width / 2, y: this.canvas.height / 2 };
  }
  get canUndo(): boolean {
    return this.patches.length > 0;
  }

  /** Gives the sheet the size of its place. A painting keeps its shape and grows with it. */
  fit(width: number, height: number): void {
    const { canvas, ctx } = this;
    // Somebody is painting. The sheet is asked again as soon as the finger is lifted.
    if (this.touched) return;
    const isNew = this.isBlank && !this.canUndo;
    if (canvas.width === width && canvas.height === height) return;
    if (!isNew && width < canvas.width * GROWS) return;
    const picture = isNew ? null : newCanvas(canvas.width, canvas.height);
    picture?.[1].drawImage(canvas, 0, 0);
    const scale = width / canvas.width;
    canvas.width = this.saved.width = width;
    canvas.height = this.saved.height = height;
    if (!picture) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(picture[0], 0, 0, width, height);
    forget(picture[0]);
    copy(canvas, this.savedCtx, { x: 0, y: 0, width, height });
    for (const patch of this.patches) {
      const { x, y, width: w, height: h } = patch.box;
      const [left, top, right, bottom] = [Math.floor(x * scale), Math.floor(y * scale), Math.ceil((x + w) * scale), Math.ceil((y + h) * scale)];
      const [before, beforeCtx] = newCanvas(right - left, bottom - top);
      beforeCtx.drawImage(patch.before, x * scale - left, y * scale - top, w * scale, h * scale);
      forget(patch.before);
      Object.assign(patch, { before, box: { x: left, y: top, width: right - left, height: bottom - top }, bytes: before.width * before.height * 4 });
    }
    this.trim();
  }

  mark = ({ x, y }: Point, radius: number): void => {
    const { left, top, right, bottom } = (this.touched ??= { left: x, top: y, right: x, bottom: y });
    this.touched = { left: Math.min(left, x - radius), top: Math.min(top, y - radius), right: Math.max(right, x + radius), bottom: Math.max(bottom, y + radius) };
  };

  /** Everything since the last time becomes one step of "undo". An eraser on an empty sheet leaves it empty. */
  commit(adds = true): boolean {
    if (!this.touched) return false;
    const { canvas } = this;
    const [x, y] = [Math.max(0, Math.floor(this.touched.left)), Math.max(0, Math.floor(this.touched.top))];
    const width = Math.min(canvas.width, Math.ceil(this.touched.right)) - x;
    const height = Math.min(canvas.height, Math.ceil(this.touched.bottom)) - y;
    this.touched = null;
    if (width <= 0 || height <= 0) return false;
    const box = { x, y, width, height };
    const [before, ctx] = newCanvas(width, height);
    ctx.drawImage(this.saved, x, y, width, height, 0, 0, width, height);
    this.patches.push({ box, before, wasBlank: this.isBlank, bytes: width * height * 4 });
    this.isBlank = adds ? false : this.isBlank || !this.hasPaint();
    this.trim();
    copy(canvas, this.savedCtx, box);
    return true;
  }

  undo(): void {
    const patch = this.patches.pop();
    if (!patch) return;
    const { x, y, width, height } = patch.box;
    for (const ctx of [this.ctx, this.savedCtx]) {
      ctx.clearRect(x, y, width, height);
      ctx.drawImage(patch.before, x, y);
    }
    this.isBlank = patch.wasBlank;
    forget(patch.before);
  }

  /** An empty sheet. It can be taken back as well: small fingers touch the wrong button. */
  clear(): void {
    const { width, height } = this.canvas;
    this.mark(this.middle, Math.max(width, height));
    this.ctx.clearRect(0, 0, width, height);
    this.commit();
    this.isBlank = true;
  }

  /** Is there anything left after the eraser? */
  private hasPaint(): boolean {
    const { width, height } = this.canvas;
    return new Uint32Array(this.ctx.getImageData(0, 0, width, height).data.buffer).some((pixel) => pixel !== 0);
  }

  private trim(): void {
    const { kept, dropped } = keepWithin(this.patches, UNDO_BYTES);
    for (const { before } of dropped) forget(before);
    this.patches = kept;
  }
}
