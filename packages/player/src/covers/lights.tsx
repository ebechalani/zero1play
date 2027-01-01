import { Art, ellipse, polygon, RAMPS, star, type Paint } from '@zero1/art';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const CAT_EARS = [[-1, 1], [1, 1]] as const;

/** Somebody at the window: the cat, still wide awake. */
function cat(a: Art, x: number, y: number, s: number) {
  a.group(`translate(${x} ${y}) scale(${s})`, () => {
    for (const [side] of CAT_EARS) a.solid(polygon([[side * 8.4, -2], [side * 8, -10.6], [side * 1.6, -6.4]], 0.2), 'orange', { shade: 0.05 });
    a.solid(ellipse(0, 0, 9.4, 7.8), 'orange', { shade: 0.08, inside: (b) => b.dot(0, 5, 4.6, 3.4, '#FFF3DC') });
    a.eyes(0, -0.4, 8.6, 1.35).dot(0, 2, 1, 0.7, '#E45C99');
  });
}

function balloon(a: Art, x: number, y: number, paint: Paint) {
  a.line(`M${x} ${y + 7}Q${x + 2} ${y + 16} ${x} ${y + 26}`, '#F4E3C6', 0.9);
  a.ball(x, y, 6.6, 8, paint);
}

/** A house at night. `lit` names the bright windows, row by row. */
function house(name: string, { cols, rows, lit, wall, roof, isParty }: { cols: number; rows: number; lit: readonly number[]; wall: Paint; roof: Paint; isParty?: boolean }): Art {
  const a = new Art(name, 120, 80);
  a.raw(`<path d="M-10-20H130V1H-10Z" fill="#16205F"/><rect x="-10" width="140" height="80" fill="${a.linear([[0, '#16205F'], [0.6, '#3B469F'], [1, '#7C70C4']])}"/>`);
  a.dot(20, 92, 58, 26, '#2C8574').dot(104, 94, 52, 27, '#236F6D');
  a.raw(`<circle cx="18" cy="17" r="17" fill="${a.radial([[0.5, '#FFEEAA', 0.45], [1, '#FFEEAA', 0]])}"/>`);
  a.ball(18, 17, 9.4, 9.4, { light: '#FFFBE6', base: '#FFE79A', deep: '#F2BE55', shade: '#C9862F' }, { gloss: false });
  for (const [x, y, r] of [[36, 8, 2.2], [104, 12, 2.8], [112, 30, 2], [8, 38, 2.2]] as const) a.flat(star(x, y, r, r * 0.42, 4, 0, 0.3), '#FFF3B8');
  const [w, h] = cols > 3 ? [14, 12.4] : [19.5, 17.2];
  const [left, top] = [60 - (cols * w) / 2, 75 - rows * h];
  a.solid(`M${left - 4} ${top - 2}H${60 + (cols * w) / 2 + 4}V79H${left - 4}Z`, wall, { shade: 0.03 });
  a.solid(polygon([[left - 11, top + 1], [left + 6, top - 14], [114 - left, top - 14], [131 - left, top + 1]], 0.16), roof, { shade: 0.1 });
  for (let i = 0; i < cols * rows; i++) {
    const [x, y] = [left + (i % cols) * w + 1.5, top + Math.floor(i / cols) * h + 1.2];
    const isLit = lit.includes(i);
    if (isLit) a.raw(`<rect x="${x - 1.4}" y="${y - 1.4}" width="${w - 0.2}" height="${h - 0.2}" rx="5" fill="#FFE27A" opacity=".55"/>`);
    a.pill(x, y, w - 3, h - 3, 'snow', { r: 3.4, gloss: false, shade: 0.05 });
    a.pill(x + 1.3, y + 1.3, w - 5.6, h - 5.6, isLit ? { light: '#FFFBDC', base: '#FFDF7A', deep: '#F7A83A', shade: '#C9620F' } : RAMPS.blue, { r: 2.4, gloss: false, shade: 0.03 });
    if (!isLit) a.line(`M${x + 2.6} ${y + h * 0.3}h${w - 8}M${x + 2.6} ${y + h * 0.5}h${w - 8}`, '#93B8FF', 0.9, 0.7);
  }
  if (isParty) {
    const colours = ['#FF6B6B', '#5CC45A', '#38BDF8', '#FF8FBC'];
    for (let i = 0; i < 8; i++) a.dot(left + 1 + (i * (cols * w - 2)) / 7, top + 2.4, 2, 2, colours[i % 4]!);
    balloon(a, 17, 45, 'coral');
    balloon(a, 104, 39, 'turquoise');
    balloon(a, 111, 49, 'yellow');
  }
  return a;
}

const small = house('cover-lights', { cols: 3, rows: 3, lit: [1, 3, 4, 5, 7], wall: 'coral', roof: 'purple' });
cat(small, 60, 48.6, 0.72);
const big = house('cover-lights-big', { cols: 5, rows: 4, lit: [2, 6, 7, 8, 12, 14, 18, 19], wall: 'turquoise', roof: 'coral' });
const party = house('cover-lights-party', { cols: 3, rows: 3, lit: [0, 1, 2, 3, 4, 5, 7, 8], wall: 'purple', roof: 'pink', isParty: true });
cat(party, 60, 48.6, 0.72);

/** One half sleeps, the other one has a party. */
const both = house('cover-lights-both', { cols: 4, rows: 3, lit: [2, 3, 6, 7, 10, 11], wall: 'sky', roof: 'orange', isParty: true });

const Cover = ({ config: { levels } }: CoverProps) => {
  const { goal, size } = levels?.[1] ?? {};
  const picture = goal === 'party' ? party : goal === 'both' ? both : size > 3 ? big : small;
  return (
    <Look y={42} width={80}>
      <Scene>
        <g dangerouslySetInnerHTML={{ __html: picture.inner() }} />
      </Scene>
    </Look>
  );
};

export const cover: EngineCover = { icon: 'lights', Cover };
