// Stones and flowers. Their places are rarely square, so the shapes are worked out for their proportions:
// a place is 100 high and `wide` across.
import { blob } from '@zero1/art';

/** Petals from their lit side to their shade. */
const PETALS = [
  ['#FFC2B8', '#FF6B6B', '#D93A58'],
  ['#FFD8E8', '#FF8FBC', '#D9508F'],
  ['#D9C8FF', '#9067F6', '#6331D2'],
  ['#FFDDB0', '#FF9640', '#E0621C'],
  ['#B4CEFF', '#4B83F3', '#2350C4'],
] as const;
export const COLOURS = PETALS.length;

/** No two stones beside each other look the same. */
const WOBBLES = [
  [0, 1.4, -0.8, 0.6, -1.4, 1, 0.4, -1.2, 1.2, -0.4],
  [1.2, -0.6, 0.9, -1.3, 0.4, -0.8, 1.4, 0.2, -1, 0.8],
  [-1, 0.5, 1.3, -0.4, 0.9, 1.1, -1.2, 0.7, -0.3, -0.9],
];

/** Rounder than a box and fuller than an egg, so that a long sum fits. */
function stonePath(wide: number, variant: number, dy = 0, share = 1): string {
  const wobbles = WOBBLES[variant];
  const points = wobbles.map((wobble, i): [number, number] => {
    const angle = ((i + 0.5) / wobbles.length) * 2 * Math.PI;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const out = (value: number, radius: number) => Math.sign(value) * Math.abs(value) ** 0.72 * (radius * share + wobble);
    return [wide / 2 + out(cos, wide * 0.42), 50 + dy + out(sin, 41)];
  });
  return blob(points, 0.92);
}

interface PetalProps {
  wide: number;
  colour: number;
  /** How far the petals reach, as a share of the place. */
  reach?: number;
  /** Size of a petal. */
  petal?: number;
}

/** A ring of petals around a place, and a darker ring behind it. */
function Petals({ wide, colour, reach = 0.57, petal = 17 }: PetalProps) {
  const size = petal * Math.min(1, wide / 100);
  const [rx, ry] = [wide * reach - size, 100 * reach - size];
  const count = Math.round((Math.PI * (rx + ry)) / (size * 1.62));
  const ring = (turn: number, fill: string, radius: number, dy = 0) =>
    Array.from({ length: count }, (_, i) => {
      const angle = ((i + turn) / count) * 2 * Math.PI;
      const [x, y] = [wide / 2 + Math.cos(angle) * rx, 50 + Math.sin(angle) * ry + dy];
      return <ellipse key={`${turn}${i}`} cx={x} cy={y} rx={radius * 1.16} ry={radius} fill={fill} transform={`rotate(${(angle * 180) / Math.PI} ${x} ${y})`} />;
    });
  return (
    <>
      {ring(0.5, PETALS[colour][2], size, 3)}
      {ring(0, `url(#nh-petal-${colour})`, size)}
    </>
  );
}

const Heart = ({ wide, share = 0.96 }: { wide: number; share?: number }) => (
  <>
    <path d={stonePath(wide, 0, 2.5, share)} fill="#E9A32B" />
    <path d={stonePath(wide, 0, -0.5, share)} fill="url(#nh-heart)" />
    <ellipse cx={wide * 0.27} cy="21" rx="9" ry="3.8" fill="#FFF" opacity=".9" transform={`rotate(-26 ${wide * 0.27} 21)`} />
  </>
);

/** All shapes once. Every stone points here, so a big garden stays quick. */
export function Shapes({ wide }: { wide: number }) {
  const box = `0 0 ${wide} 100`;
  return (
    <svg className="nh-shapes" aria-hidden="true">
      <defs>
        <radialGradient id="nh-stone" cx=".3" cy=".2" r="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".45" stopColor="#FBF4E8" />
          <stop offset=".8" stopColor="#EFE1CC" />
          <stop offset="1" stopColor="#D8C0A2" />
        </radialGradient>
        <radialGradient id="nh-heart" cx=".32" cy=".22" r=".95">
          <stop offset="0" stopColor="#FFFDF0" />
          <stop offset=".5" stopColor="#FFF0B8" />
          <stop offset="1" stopColor="#FFCF56" />
        </radialGradient>
        {PETALS.map(([light, base, deep], colour) => (
          <radialGradient key={colour} id={`nh-petal-${colour}`} cx=".34" cy=".26" r=".85">
            <stop offset="0" stopColor={light} />
            <stop offset=".5" stopColor={base} />
            <stop offset="1" stopColor={deep} />
          </radialGradient>
        ))}
        {WOBBLES.map((_, variant) => (
          <symbol overflow="visible" key={variant} id={`nh-stone-${variant}`} viewBox={box}>
            <path d={stonePath(wide, variant, 9, 1.03)} fill="#0E5B4E" opacity=".3" />
            <path d={stonePath(wide, variant, 5)} fill="#A07C63" />
            <path d={stonePath(wide, variant, 3)} fill="#CBAA88" />
            <path d={stonePath(wide, variant, -1.5)} fill="url(#nh-stone)" />
            <ellipse cx={wide * 0.25} cy="19" rx="9" ry="3.8" fill="#FFF" opacity=".95" transform={`rotate(-26 ${wide * 0.25} 19)`} />
          </symbol>
        ))}
        {PETALS.map((_, colour) => (
          <symbol overflow="visible" key={colour} id={`nh-flower-${colour}`} viewBox={box}><Petals wide={wide} colour={colour} /></symbol>
        ))}
        <symbol overflow="visible" id="nh-middle" viewBox={box}><Heart wide={wide} /></symbol>
        <symbol overflow="visible" id="nh-daisy" viewBox="-20 -20 40 40">
          {[0, 60, 120].map((turn) => <ellipse key={turn} rx="17" ry="6.4" cy="1.6" fill="#C9D6F5" transform={`rotate(${turn + 30})`} />)}
          {[0, 60, 120].map((turn) => <ellipse key={turn} rx="17" ry="6.4" fill="#FFF" transform={`rotate(${turn})`} />)}
          <circle r="6.6" cy=".8" fill="#F08C1A" />
          <circle r="6.2" fill="#FFCB3D" />
        </symbol>
        <symbol overflow="visible" id="nh-tuft" viewBox="-20 -20 40 40">
          <path d="M-3 12C-6 2-10-4-16-7-8-8-1-1 1 12Z" fill="#2E9E5B" />
          <path d="M3 12C5 2 10-4 16-6 9-8 1-2-1 12Z" fill="#3FB05A" />
          <path d="M-2.6 12C-3 0-1-8 2-14 5-6 4 2 3 12Z" fill="#8ADB6B" />
        </symbol>
      </defs>
    </svg>
  );
}

/** A flower with a wide middle for what is written in it. Needs the colours of `Shapes` on the same page. */
export function Blossom({ wide, colour, className }: { wide: number; colour: number; className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${wide} 100`} aria-hidden="true">
      <Petals wide={wide} colour={colour} reach={0.5} petal={16} />
      <Heart wide={wide} share={0.82} />
    </svg>
  );
}

/** A small flower to count, or the ring where one is missing. */
export function Bud({ colour }: { colour: number | null }) {
  if (colour === null) return <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="30" className="nh-gap" /></svg>;
  const petals = Array.from({ length: 6 }, (_, i) => ({ x: 50 + Math.cos((i * Math.PI) / 3) * 27, y: 50 + Math.sin((i * Math.PI) / 3) * 27 }));
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {petals.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="20" fill={`url(#nh-petal-${colour})`} />)}
      <circle cx="50" cy="50" r="17" fill="url(#nh-heart)" />
    </svg>
  );
}

/** The outline of a stone on paper. */
export const paperStone = (wide: number, variant: number) => stonePath(wide, variant % WOBBLES.length);
export const VARIANTS = WOBBLES.length;
