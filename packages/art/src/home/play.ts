import { polygon, roundRect } from '../kit.ts';
import { drum } from '../islands/diorama.ts';
import { bead, cast, type PlaceDrawing } from './tools.ts';

/** The biggest button of the app: a Zero you can press, with Zeros and Ones running around it. */
export const play: PlaceDrawing = {
  width: 440,
  height: 500,
  pieces: [
    {
      box: [0, 330, 440, 170],
      draw: (a) => {
        cast(a, 220, 424, 186, 0.46);
        drum(a, 220, 418, 156, 34, 'cream', { lid: 'cream', gloss: false });
        for (const [i, paint] of (['coral', 'yellow', 'turquoise', 'blue', 'turquoise', 'yellow', 'coral'] as const).entries()) {
          const angle = Math.PI * (0.15 + (0.7 * i) / 6);
          const [x, y] = [220 - Math.cos(angle) * 156, 401 + Math.sin(angle) * 56];
          if (i % 2) a.pill(x - 5, y - 11, 10, 22, paint, { gloss: false });
          else bead(a, x, y, 9.5, paint, 10.5);
        }
      },
    },
    { box: [20, 0, 400, 404], draw: (a) => a.ring(220, 200, 196, 198, 48, 'yellow') },
    {
      name: 'wheel',
      box: [20, 0, 400, 400],
      pivot: [220, 200],
      draw: (a) => {
        for (let i = 0; i < 12; i++) {
          a.group(`rotate(${i * 30} 220 200)`, () => {
            if (i % 2) a.flat(roundRect(214, 13, 12, 25, 6), '#FFFBEA');
            else a.dot(220, 25.5, 10.5, 10.5, '#FFFBEA');
          });
        }
      },
    },
    {
      name: 'face',
      box: [66, 46, 308, 312],
      draw: (a) => {
        a.dot(220, 201, 151, 153, '#C9620F', 0.55);
        a.ball(220, 199, 146, 148, 'coral', { shade: 0.055, gloss: false, inside: () => a.dot(196, 92, 120, 62, '#FFFFFF', 0.16, -14) });
        a.shine(136, 116, 30, 13, -40, 0.75);
        const sign = polygon([[178, 122], [178, 278], [310, 200]], 0.24);
        a.group('translate(5 8)', () => a.flat(sign, '#A92B55', 0.5));
        a.solid(sign, 'snow', { shade: 0.06 });
      },
    },
  ],
};
