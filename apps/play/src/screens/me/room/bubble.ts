/** A part of the window, in pixels. */
export type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

export interface BubbleSurroundings {
  /** The part of the room that is on the screen. */
  view: Box;
  /** The name of the child. */
  sign: Box;
  /** The button that leads home, in one of the upper corners. */
  home: Box;
}

/** To the edges of the window, and to the other things. */
const EDGE = 12;
const GAP = 8;
/** The tail never comes closer than this to a round corner. */
const CORNER = 60;

/**
 * How far a speech bubble moves from its place above the one who speaks: to the side, and down.
 * It leans away from the name of the child, stays inside the window and leaves the way home free.
 * Its tail goes on pointing at the one who speaks.
 */
export function makeWay({ left, top, right, bottom }: Box, { view, sign, home }: BubbleSurroundings): { shift: number; sink: number } {
  const width = right - left;
  const isOnSign = bottom > sign.top && top < sign.bottom && right > sign.left && left < sign.right;
  const lean = !isOnSign ? 0 : sign.left + sign.right < left + right ? sign.right + GAP - left : sign.left - GAP - right;

  // High up, it stands beside the way home if there is space, and otherwise below it.
  const isHigh = top < home.bottom + GAP;
  const isHomeLeft = home.left - view.left < view.right - home.right;
  const beside = isHomeLeft ? { from: home.right + GAP, to: view.right - EDGE } : { from: view.left + EDGE, to: home.left - GAP };
  const { from, to } = isHigh && beside.to - beside.from >= width ? beside : { from: view.left + EDGE, to: view.right - EDGE };

  const most = Math.max(width / 2 - CORNER, 0);
  const shift = Math.min(Math.max(Math.max(Math.min(lean, to - right), from - left), -most), most);
  const isOnHome = isHigh && left + shift < home.right && right + shift > home.left;
  return { shift, sink: Math.max((isOnHome ? home.bottom : view.top) + GAP - top, 0) };
}
