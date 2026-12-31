// Where the buttons are: beside the window like on a handheld, or below it on an upright screen.
import { clamp } from '../kit/pictures.ts';

export interface ConsolePlan {
  side: 'beside' | 'below';
  /** Pixels of a small button. A big one has one and a half times as much. */
  unit: number;
  /** Around the window and between the parts. */
  frame: number;
  /** There is room between the buttons for the holes of a loudspeaker. */
  isTall: boolean;
}

export function planConsole(width: number, height: number, scale = 1): ConsolePlan {
  const isWide = width > height * 1.22;
  const unit = isWide ? Math.min(width * 0.088, height * 0.2) : Math.min(width * 0.19, height * 0.12);
  const pixels = Math.round(clamp(unit * scale, 64, 124));
  return { side: isWide ? 'beside' : 'below', unit: pixels, isTall: isWide && height > pixels * 5, frame: Math.round(clamp(Math.min(width, height) * 0.022, 7, 18)) };
}
