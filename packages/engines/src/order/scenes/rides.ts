// What carries the cards: a train for numbers, a caterpillar for letters and words. Both come from the left; in Arabic they are mirrored.
import { Art, ellipse, roundRect } from '@zero1/art/kit.ts';

const make = (name: string, width: number, height: number, draw: (a: Art) => void) => {
  let svg = '';
  return () => {
    if (!svg) {
      const art = new Art(`order-${name}`, width, height);
      draw(art);
      svg = art.toSvg();
    }
    return svg;
  };
};

/** The locomotive, without its wheels: 150 × 130, of which the lowest 30 belong to the wheels. */
export const locomotive = make('loco', 150, 130, (a) => {
  a.solid(roundRect(26, 4, 22, 40, 6), 'ink').pill(18, 2, 38, 13, 'ink', { r: 6, gloss: false });
  a.solid(roundRect(8, 36, 92, 56, 26), 'coral').line('M66 38V90', '#FFE08A', 5).ball(78, 34, 11, 10, 'yellow', { gloss: false });
  a.solid(roundRect(84, 8, 60, 84, 10), 'red').pill(77, 2, 72, 14, 'yellow', { r: 6, gloss: false });
  a.solid(roundRect(96, 24, 36, 32, 8), 'sky', { shade: 0.05 }).ball(8, 62, 9, 9, 'yellow', { gloss: false });
  // Its face looks where it goes.
  a.eyes(30, 58, 20, 4.6).cheeks(30, 69, 34, 4.4).smile(30, 68, 9);
  a.pill(4, 88, 142, 15, 'ink', { r: 6, gloss: false }).solid('M6 90L-2 108H22L24 90Z', 'yellow', { shade: 0.05 });
});

export const wheel = make('wheel', 40, 40, (a) => {
  a.ball(20, 20, 19, 19, 'ink', { gloss: false }).ball(20, 20, 13, 13, 'metal', { gloss: false }).line('M20 9V31M9 20H31', '#8593C4', 3).ball(20, 20, 4.5, 4.5, 'yellow', { gloss: false });
});

/** The caterpillar's head: 120 × 120. */
export const head = make('head', 120, 120, (a) => {
  a.tube('M40 30Q34 14 24 10', 5, 'bark', { gloss: false }).tube('M66 26Q70 10 82 8', 5, 'bark', { gloss: false }).ball(22, 10, 8, 8, 'coral').ball(84, 8, 8, 8, 'coral');
  a.shadow(60, 112, 40, 8, 0.2).ball(56, 66, 46, 44, 'yellow').eyes(50, 62, 36, 6.6).cheeks(50, 78, 62, 7.5).smile(50, 76, 17, { open: true });
});

/** A pair of feet: 60 × 24. */
export const feet = make('feet', 60, 24, (a) => {
  for (const x of [16, 44]) a.tube(`M${x} 0V10`, 9, 'orange', { gloss: false }).solid(ellipse(x - 2, 16, 12, 7), 'orange', { shade: 0.05 });
});
