import { useLayoutEffect, useRef } from 'react';
import type { Room } from './layout.ts';
import type { Painter } from './PuzzlePicture.tsx';
import { KNOB, type Grid } from './shapes.ts';

/** Finer than this nobody sees, but every canvas costs memory. */
const FINEST = 2;
/** The light on the upper left edge and the shade on the lower right one: many thin steps look round. The last one is the sharp glint. */
const EDGES = [0.1, 0.085, 0.07, 0.056, 0.043, 0.031, 0.02];
/** On large tiles the edge stays an edge: pixels. */
const WIDEST = 150;
const LIGHT = 0.115;
const DARK = 0.075;
const SHADE = '50 22 110';
/** Without a print, until the picture has come. */
const BLANK = '#ebe5fa';

export interface PieceCanvasProps {
  painter: Painter | null;
  /** The outline of the piece, from the upper left corner of its place. */
  path: string;
  piece: number;
  grid: Grid;
  cell: Room;
  /** It lies on the table and throws a shadow. Otherwise it is part of the picture. */
  isLoose: boolean;
}

/**
 * One piece of the picture, painted once with its light and its shadow. After that it is a
 * small bitmap: moving it costs nothing, on the slowest computer.
 */
export function PieceCanvas({ painter, path, piece, grid, cell, isLoose }: PieceCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height } = cell;
  const { cols, rows } = grid;
  const size = Math.min(width, height);
  /** Room around the place, for knobs and the shadow. */
  const margin = Math.ceil(size * (KNOB + 0.12));

  useLayoutEffect(() => {
    const element = canvas.current!;
    const density = Math.min(FINEST, Math.max(1, devicePixelRatio));
    element.width = Math.round((width + margin * 2) * density);
    element.height = Math.round((height + margin * 2) * density);
    // Painted by the processor: many small canvases would only keep the graphics chip busy.
    const pen = element.getContext('2d', { willReadFrequently: true });
    if (!pen) return;
    const shape = new Path2D(path);
    pen.setTransform(density, 0, 0, density, margin * density, margin * density);
    if (isLoose) {
      pen.save();
      pen.shadowColor = `rgb(${SHADE} / 0.42)`;
      pen.shadowBlur = size * 0.09 * density;
      pen.shadowOffsetX = size * 0.02 * density;
      pen.shadowOffsetY = size * 0.05 * density;
      pen.fill(shape);
      pen.restore();
    }
    pen.clip(shape);
    pen.save();
    pen.translate(-(piece % cols) * width, -Math.floor(piece / cols) * height);
    if (painter) painter(pen, cols * width, rows * height);
    else {
      pen.fillStyle = BLANK;
      pen.fillRect(-width, -height, (cols + 2) * width, (rows + 2) * height);
    }
    pen.restore();
    pen.lineJoin = 'round';
    for (const share of EDGES) {
      pen.lineWidth = Math.min(size, WIDEST) * share;
      for (const [colour, strength, side] of [[SHADE, DARK, -1], ['255 255 255', LIGHT, 1]] as const) {
        pen.save();
        pen.translate((side * pen.lineWidth) / 2, (side * pen.lineWidth) / 2);
        pen.strokeStyle = `rgb(${colour} / ${strength * (isLoose ? 1 : 0.75)})`;
        pen.stroke(shape);
        pen.restore();
      }
    }
  }, [painter, path, piece, cols, rows, width, height, size, margin, isLoose]);

  return <canvas ref={canvas} className="jig-canvas" style={{ left: -margin, top: -margin, width: width + margin * 2, height: height + margin * 2 }} aria-hidden />;
}
