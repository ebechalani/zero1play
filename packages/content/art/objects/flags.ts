// Country flags with their real proportions of colour and shape, on a softly
// folded cloth. Drawn in a 3 by 2 field, except Switzerland, which is square.
import { ellipse, polygon, roundRect, star, type Art } from '../../../art/src/kit.ts';
import { object, type Drawing } from '../define.ts';

const W = 450;
const H = 300;

/** `paint` draws the design in a field of `w` by `h` that starts at (0, 0). */
function flag(id: string, paint: (a: Art) => void, w = W, h = H): Drawing {
  return object(id, (a) => {
    a.group(`translate(${(512 - w) / 2} ${(512 - h) / 2})`, () => {
      const cloth = roundRect(0, 0, w, h, 24);
      a.group('translate(5 9)', () => a.flat(cloth, '#1E2A5A', 0.22));
      a.clip(cloth, () => {
        paint(a);
        // Folds: soft light and shade running down the cloth.
        a.flat(
          `M0 0H${w}V${h}H0Z`,
          a.linear([[0, '#1E2A5A', 0.1], [0.14, '#FFFFFF', 0.2], [0.34, '#1E2A5A', 0.06], [0.52, '#FFFFFF', 0.16], [0.74, '#1E2A5A', 0.09], [0.9, '#FFFFFF', 0.12], [1, '#1E2A5A', 0.16]], 8),
        );
        a.line(`M24 3H${w - 24}`, '#FFFFFF', 5, 0.4);
      });
    });
  });
}

const box = (a: Art, x: number, y: number, w: number, h: number, color: string) => a.flat(`M${x} ${y}h${w}v${h}h${-w}Z`, color);
const rows = (a: Art, colors: string[], weights = colors.map(() => 1)) => {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let y = 0;
  colors.forEach((color, i) => {
    const h = (H * weights[i]) / total;
    box(a, 0, y, W, h + 0.5, color);
    y += h;
  });
};
const columns = (a: Art, colors: string[]) => colors.forEach((color, i) => box(a, (W * i) / colors.length, 0, W / colors.length + 0.5, H, color));

/** The cedar: green, trunk included, reaching from one red band to the other. */
const cedar = (a: Art) => {
  const green = '#00A651';
  a.group(`translate(${W / 2} ${H / 2})`, () => {
    a.flat('M-9 40C-8 56 -14 68 -22 75H22C14 68 8 56 9 40Z', green);
    for (const [y, half] of [[-52, 24], [-28, 44], [-2, 64], [26, 84]] as const) {
      a.flat(
        `M0 ${y - 24}C${half * 0.3} ${y - 10} ${half * 0.7} ${y + 2} ${half} ${y + 8}C${half * 0.82} ${y + 12} ${half * 0.66} ${y + 10} ${half * 0.5} ${y + 15}C${half * 0.3} ${y + 9} ${half * 0.16} ${y + 18} 0 ${y + 13}C${-half * 0.16} ${y + 18} ${-half * 0.3} ${y + 9} ${-half * 0.5} ${y + 15}C${-half * 0.66} ${y + 10} ${-half * 0.82} ${y + 12} ${-half} ${y + 8}C${-half * 0.7} ${y + 2} ${-half * 0.3} ${y - 10} 0 ${y - 24}Z`,
        green,
      );
    }
    a.flat('M0 -78C6 -66 12 -58 18 -52H-18C-12 -58 -6 -66 0 -78Z', green);
  });
};

const MAPLE_LEAF =
  'm4890 4430-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z';

export default [
  flag('flag-lebanon', (a) => {
    rows(a, ['#ED1C24', '#FFFFFF', '#ED1C24'], [1, 2, 1]);
    cedar(a);
  }),
  flag('flag-france', (a) => columns(a, ['#0055A4', '#FFFFFF', '#EF4135'])),
  flag('flag-italy', (a) => columns(a, ['#008C45', '#FFFFFF', '#CD212A'])),
  flag('flag-germany', (a) => rows(a, ['#1B1B1B', '#DD0000', '#FFCE00'])),
  // The civil flag, which carries no coat of arms.
  flag('flag-spain', (a) => rows(a, ['#AA151B', '#F1BF00', '#AA151B'], [1, 2, 1])),
  flag('flag-japan', (a) => {
    box(a, 0, 0, W, H, '#FFFFFF');
    a.dot(W / 2, H / 2, H * 0.3, H * 0.3, '#BC002D');
  }),
  flag('flag-uae', (a) => {
    rows(a, ['#00843D', '#FFFFFF', '#1B1B1B']);
    box(a, 0, 0, W / 4, H, '#EF3340');
  }),
  flag('flag-jordan', (a) => {
    rows(a, ['#1B1B1B', '#FFFFFF', '#007A3D']);
    a.flat(`M0 0L${W / 2} ${H / 2}L0 ${H}Z`, '#CE1126');
    a.flat(star(W * 0.165, H / 2, 25, 11.5, 7, -90, 0), '#FFFFFF');
  }),
  flag('flag-canada', (a) => {
    box(a, 0, 0, W, H, '#FFFFFF');
    box(a, 0, 0, W / 4, H, '#D52B1E');
    box(a, (W * 3) / 4, 0, W / 4 + 1, H, '#D52B1E');
    const s = 0.0545;
    a.raw(`<path fill="#D52B1E" transform="translate(${W / 2 - 4800 * s} ${H / 2 - 2415 * s}) scale(${s})" d="${MAPLE_LEAF}"/>`);
  }),
  flag('flag-brazil', (a) => {
    box(a, 0, 0, W, H, '#009C3B');
    a.flat(`M${W / 2} ${H * 0.085}L${W * 0.915} ${H / 2}L${W / 2} ${H * 0.915}L${W * 0.085} ${H / 2}Z`, '#FFDF00');
    const globe = ellipse(W / 2, H / 2, H * 0.25, H * 0.25);
    a.flat(globe, '#002776');
    a.clip(globe, () => a.line(`M${W / 2 - 86} ${H / 2 - 9}Q${W / 2 - 4} ${H / 2 - 30} ${W / 2 + 84} ${H / 2 + 35}`, '#FFFFFF', 13));
    for (const [x, y, r] of [[-48, 14, 4.5], [-30, 34, 5.5], [-12, 22, 4], [6, 46, 5.5], [22, 30, 4.5], [-6, 60, 4], [36, 46, 4], [20, -42, 4.5], [-22, 54, 3.5]] as const) a.flat(star(W / 2 + x, H / 2 + y, r, r * 0.42, 5, -90, 0), '#FFFFFF');
  }),
  flag('flag-egypt', (a) => {
    rows(a, ['#CE1126', '#FFFFFF', '#1B1B1B']);
    // The Eagle of Saladin, simplified: spread wings, a shield on the chest, a scroll below.
    const gold = '#C09300';
    a.group(`translate(${W / 2} ${H / 2})`, () => {
      a.flat('M-6 -40C-2 -46 8 -46 11 -38L17 -35L10 -32C10 -26 12 -23 16 -20C27 -22 33 -27 37 -35C41 -14 38 12 24 30L13 24V36H-13V24L-24 30C-38 12 -41 -14 -37 -35C-33 -27 -27 -22 -16 -20C-11 -23 -9 -27 -9 -32Z', gold);
      a.flat('M-20 36H20L24 46H-24Z', gold);
      a.flat('M-11 -14H11V8C11 17 5 22 0 24C-5 22 -11 17 -11 8Z', '#FFFFFF');
      box(a, -11, -14, 7.4, 32, '#CE1126');
      box(a, 3.6, -14, 7.4, 32, '#1B1B1B');
      for (const side of [-1, 1]) for (const [x, top, bottom] of [[20, -13, 24], [27, -18, 17], [33, -24, 6]] as const) a.line(`M${side * x} ${top}L${side * (x - 2)} ${bottom}`, '#FFFFFF', 1.6, 0.75);
    });
  }),
  flag('flag-usa', (a) => {
    for (let i = 0; i < 13; i++) box(a, 0, (H * i) / 13, W, H / 13 + 0.4, i % 2 === 0 ? '#B31942' : '#FFFFFF');
    const w = W * 0.42;
    const h = (H * 7) / 13;
    box(a, 0, 0, w, h, '#0A3161');
    const one = a.def((key) => `<path id="${key}" d="${star(0, 0, 8.2, 3.2, 5, -90, 0)}" fill="#FFFFFF"/>`);
    let stars = '';
    for (let row = 0; row < 9; row++) {
      const count = row % 2 === 0 ? 6 : 5;
      for (let i = 0; i < count; i++) stars += `<use href="#${one}" x="${((w * (i * 2 + (row % 2 === 0 ? 1 : 2))) / 12).toFixed(1)}" y="${((h * (row + 1)) / 10).toFixed(1)}"/>`;
    }
    a.raw(stars);
  }),
  flag('flag-uk', (a) => {
    // The Union Flag is drawn on its 60 by 30 grid and stretched to the field.
    a.raw(`<g transform="scale(${W / 60} ${H / 30})">`);
    box(a, 0, 0, 60, 30, '#012169');
    a.raw('<path d="M0 0L60 30M60 0L0 30" stroke="#FFFFFF" stroke-width="6" fill="none"/>');
    a.clip('M30 15H60V30ZM30 15V30H0ZM30 15H0V0ZM30 15V0H60Z', () => a.raw('<path d="M0 0L60 30M60 0L0 30" stroke="#C8102E" stroke-width="4" fill="none"/>'));
    a.raw('<path d="M30 0V30M0 15H60" stroke="#FFFFFF" stroke-width="10" fill="none"/><path d="M30 0V30M0 15H60" stroke="#C8102E" stroke-width="6" fill="none"/></g>');
  }),
  flag(
    'flag-switzerland',
    (a) => {
      box(a, 0, 0, 400, 400, '#DA291C');
      a.flat(polygon([[162.5, 75], [237.5, 75], [237.5, 162.5], [325, 162.5], [325, 237.5], [237.5, 237.5], [237.5, 325], [162.5, 325], [162.5, 237.5], [75, 237.5], [75, 162.5], [162.5, 162.5]], 0), '#FFFFFF');
    },
    400,
    400,
  ),
];
