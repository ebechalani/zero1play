/** Milliseconds between two pictures. Above this, a computer cannot keep up with everything that moves. */
const SLOW_MS = 28;
const PICTURES = 60;

/** How long one picture takes, usually. A single long pause does not count, nor does the time when nobody looks. */
const usualPicture = () =>
  new Promise<number>((resolve) => {
    const gaps: number[] = [];
    let last = 0;
    const next = (now: number) => {
      if (last > 0) gaps.push(now - last);
      last = now;
      if (gaps.length < PICTURES) requestAnimationFrame(next);
      else resolve(gaps.sort((a, b) => a - b)[PICTURES / 2]);
    };
    requestAnimationFrame(next);
  });

/**
 * On old school computers everything gets sluggish when too much moves at once. So the app
 * looks once, when a screen has come to rest, whether this one keeps up. If not, the
 * friends rest between their movements (`data-pace` in mascot.css), and games stay quick.
 */
export async function findPace(root: HTMLElement = document.documentElement): Promise<void> {
  // Two times in a row, because something else may have kept the computer busy.
  for (let times = 0; times < 2; times++) if ((await usualPicture()) < SLOW_MS) return;
  root.dataset.pace = 'slow';
}

/** Whether the next screen opens as a circle: not for somebody who wants it calm, nor on a device that cannot draw it. */
export const opensAsCircle = ({ dataset }: HTMLElement = document.documentElement) => dataset.motion !== 'reduced' && dataset.circle !== 'none';

/** That circle usually has more than 25 pictures. With fewer than these it does not grow, it jumps. */
const CIRCLE_PICTURES = 6;

/**
 * Where no graphics chip helps, Safari's engine may need half a second for each picture of that circle, and the app seems
 * to have got stuck. After two circles like that, the screens change without one, until the app starts again.
 */
export function watchCircle(root: HTMLElement = document.documentElement): void {
  let pictures = 0;
  let jumps = 0;
  const count = () => void (++pictures < CIRCLE_PICTURES && requestAnimationFrame(count));
  const judge = (isGood: boolean) => {
    jumps = isGood ? 0 : jumps + 1;
    if (jumps === 2) root.dataset.circle = 'none';
  };
  const listen = (type: 'animationstart' | 'animationend', then: () => void) =>
    root.addEventListener(type, ({ pseudoElement }) => void (pseudoElement.startsWith('::view-transition') && then()));
  listen('animationstart', () => {
    pictures = 0;
    requestAnimationFrame(count);
  });
  listen('animationend', () => judge(pictures >= CIRCLE_PICTURES));

  // Nothing moves until the next screen is ready. After four seconds, the browser stops waiting and gives up the circle.
  const { startViewTransition } = document;
  if (!startViewTransition) return;
  const open: typeof startViewTransition = (change) => {
    const circle = startViewTransition.call(document, change);
    const ready = circle.ready.catch((reason: DOMException) => {
      if (reason.name !== 'TimeoutError') throw reason;
      judge(false);
    });
    return Object.defineProperty(circle, 'ready', { value: ready });
  };
  // The router looks for this function before every change, also on the way back with the button of a browser or a tablet.
  Object.defineProperty(document, 'startViewTransition', { configurable: true, get: () => (opensAsCircle(root) ? open : undefined) });
}
