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
