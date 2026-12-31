// Roman numerals, drawn as if they were cut into stone, and what helps to understand them.
import { useLocale } from '@zero1/i18n';
import { partsOf, type Stone } from './roman.ts';

/** Width and strokes of each letter, 100 high. The second path holds the feet. */
const GLYPHS: Record<Stone, { width: number; body: string; feet: string }> = {
  I: { width: 40, body: 'M20 14V86', feet: 'M9 11H31M9 89H31' },
  V: { width: 84, body: 'M17 13 42 86 67 13', feet: 'M7 11H27M57 11H77' },
  X: { width: 84, body: 'M17 13 67 87M67 13 17 87', feet: 'M7 11H27M57 11H77M7 89H27M57 89H77' },
  L: { width: 66, body: 'M20 14V87H56V74', feet: 'M9 11H31M9 89H20' },
  C: { width: 82, body: 'M69 31A33 38 0 1 0 69 69', feet: 'M69 20V32M69 68V80' },
  D: { width: 80, body: 'M21 13V87H34A34 37 0 0 0 34 13H21', feet: 'M9 12H21M9 88H21' },
  M: { width: 106, body: 'M20 87V15L53 66 86 15V87', feet: 'M10 12H21M85 12H96M9 89H31M75 89H97' },
};
const SPACE = 8;
const widthOf = (text: string) => [...text].reduce((sum, stone) => sum + GLYPHS[stone as Stone].width + SPACE, -SPACE);

/** The letters of a numeral inside another drawing. `x` is their left edge. */
export function Letters({ text, x = 0 }: { text: string; x?: number }) {
  let at = x;
  return [...text].map((stone, i) => {
    const { width, body, feet } = GLYPHS[stone as Stone];
    const left = at;
    at += width + SPACE;
    return (
      <g key={i} transform={`translate(${left} 0)`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d={body} strokeWidth="14" />
        <path d={feet} strokeWidth="9" />
      </g>
    );
  });
}

/** One stone or a whole numeral, as big as the box around it. */
export const Numeral = ({ text, className }: { text: string; className?: string }) => (
  <svg viewBox={`0 0 ${widthOf(text)} 100`} className={className} aria-hidden>
    <Letters text={text} />
  </svg>
);

/** Room for the sticks or the sum below a numeral. */
const BELOW = { sticks: 62, value: 58 };

/** A numeral and below each of its parts what it stands for: so many sticks, or its value. */
export function ExplainedNumeral({ value, below, className }: { value: number; below: 'sticks' | 'value' | null; className?: string }) {
  const { n } = useLocale();
  const parts = partsOf(value);
  /** Parts stand further apart than letters, so that IV is seen as one thing. */
  const gap = below ? 26 : SPACE;
  const boxes = parts.map(({ text, value: worth }) => Math.max(widthOf(text), below === 'sticks' ? sticksWidth(worth) : below === 'value' ? 14 + n(worth).length * 25 : 0));
  const width = boxes.reduce((sum, box) => sum + box + gap, -gap);
  const lefts = boxes.map((_, i) => boxes.slice(0, i).reduce((sum, box) => sum + box + gap, 0));
  return (
    <svg viewBox={`0 -4 ${width} ${108 + (below ? BELOW[below] : 0)}`} className={className} aria-hidden>
      {parts.map(({ text, value: worth }, i) => (
        <g key={i} transform={`translate(${lefts[i]} 0)`}>
          <Letters text={text} x={(boxes[i] - widthOf(text)) / 2} />
          {below === 'value' && (
            <text x={boxes[i] / 2} y="148" textAnchor="middle" className="codes-worth">
              {n(worth)}
            </text>
          )}
          {below === 'sticks' && (
            <g transform={`translate(${(boxes[i] - sticksWidth(worth)) / 2} 114)`}>
              <Sticks worth={worth} />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

const STICK = 11;
/** IV is a bundle of five without one, and IX a bundle of ten. */
const bundleOf = (worth: number) => (worth === 4 ? 5 : worth === 9 ? 10 : worth);
const sticksWidth = (worth: number) => bundleOf(worth) * STICK;

/** Up to ten sticks, tied together. What is taken away has left only its outline. */
function Sticks({ worth }: { worth: number }) {
  const bundle = bundleOf(worth);
  return (
    <>
      {Array.from({ length: bundle }, (_, i) => {
        // A numeral has the small stone on the left, and there the stick is missing.
        const isGone = i < bundle - worth;
        return <rect key={i} x={i * STICK + 1.6} y={isGone ? 4 : 0} width={STICK - 3.2} height="44" rx={(STICK - 3.2) / 2} className={isGone ? 'codes-stick-gone' : 'codes-stick'} />;
      })}
      {bundle > 1 && <rect x={(bundle - worth) * STICK - 1} y="17" width={worth * STICK + 2} height="9" rx="4.5" className="codes-band" />}
    </>
  );
}

/** All sticks of a number, in the same bundles as its numeral, but without telling it. */
export function StickPile({ value, className }: { value: number; className?: string }) {
  const parts = partsOf(value).map(({ value: worth }) => worth);
  const gap = 12;
  const width = parts.reduce((sum, worth) => sum + sticksWidth(worth) + gap, -gap);
  let at = 0;
  return (
    <svg viewBox={`-2 -3 ${width + 4} 54`} className={className} aria-hidden>
      {parts.map((worth, i) => {
        const left = at;
        at += sticksWidth(worth) + gap;
        return (
          <g key={i} transform={`translate(${left} 0)`}>
            <Sticks worth={worth} />
          </g>
        );
      })}
    </svg>
  );
}

/** Where an hour stands: 12 is on top. */
const spot = (hour: number, radius: number) => {
  const angle = (hour * Math.PI) / 6;
  return { x: 100 + radius * Math.sin(angle), y: 100 - radius * Math.cos(angle) };
};

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const ROMAN_HOURS = HOURS.map((hour) => partsOf(hour).map(({ text }) => text).join(''));

export interface RomanClockProps {
  hour: number;
  /** The numeral of this hour is missing, because it is to be written. */
  isMissing?: boolean;
  className?: string;
}

/** A clock with Roman numerals whose hand points at the hour in question. */
export function RomanClock({ hour, isMissing = false, className }: RomanClockProps) {
  const asked = spot(hour, 63);
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <circle cx="100" cy="103" r="97" className="codes-clock-shade" />
      <circle cx="100" cy="98" r="97" fill="url(#codes-ring)" />
      <circle cx="100" cy="99" r="83" className="codes-clock-rim" />
      <circle cx="100" cy="100" r="81" fill="url(#codes-face)" />
      <path d="M28 62A84 84 0 0 1 70 22" className="codes-shine" strokeWidth="8" />
      <circle cx={asked.x} cy={asked.y} r="19" className="codes-clock-asked" />
      {HOURS.map((each, i) => {
        if (each === hour && isMissing) return null;
        const { x, y } = spot(each, 63);
        const scale = each === hour ? 0.23 : 0.18;
        return (
          <g key={each} className={each === hour ? 'codes-hour-asked' : 'codes-hour'} transform={`translate(${x - (widthOf(ROMAN_HOURS[i]) * scale) / 2} ${y - 50 * scale}) scale(${scale})`}>
            <Letters text={ROMAN_HOURS[i]} />
          </g>
        );
      })}
      <g transform={`rotate(${hour * 30} 100 100)`}>
        <rect x="95" y="62" width="10" height="46" rx="5" className="codes-hand" />
      </g>
      <circle cx="100" cy="100" r="9" className="codes-hand" />
      <circle cx="97.5" cy="97" r="2.6" fill="#fff" opacity=".7" />
    </svg>
  );
}

/** Colours that several drawings share. It stands once on the stage. */
export const Paints = () => (
  <svg width="0" height="0" className="codes-paints" aria-hidden>
    <defs>
      <linearGradient id="codes-ring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#93b8ff" />
        <stop offset=".45" stopColor="#2563eb" />
        <stop offset="1" stopColor="#1b46b8" />
      </linearGradient>
      <radialGradient id="codes-face" cx=".38" cy=".3" r=".85">
        <stop offset="0" stopColor="#fffdf6" />
        <stop offset=".7" stopColor="#fff4da" />
        <stop offset="1" stopColor="#f3d9a6" />
      </radialGradient>
      <radialGradient id="codes-glass-off" cx=".34" cy=".28" r=".85">
        <stop offset="0" stopColor="#f3f7ff" />
        <stop offset=".45" stopColor="#c3d0f0" />
        <stop offset="1" stopColor="#8593c4" />
      </radialGradient>
      <radialGradient id="codes-glass-on" cx=".36" cy=".3" r=".8">
        <stop offset="0" stopColor="#fffbe0" />
        <stop offset=".45" stopColor="#ffdf6b" />
        <stop offset="1" stopColor="#f59a1c" />
      </radialGradient>
      <radialGradient id="codes-halo">
        <stop offset=".55" stopColor="#ffd84d" stopOpacity=".7" />
        <stop offset="1" stopColor="#ffd84d" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="codes-metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#e3eafb" />
        <stop offset=".5" stopColor="#b7c4e6" />
        <stop offset="1" stopColor="#7381b4" />
      </linearGradient>
      <linearGradient id="codes-brass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe9a8" />
        <stop offset=".45" stopColor="#fbbf24" />
        <stop offset="1" stopColor="#d9811a" />
      </linearGradient>
      <linearGradient id="codes-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffdfa8" />
        <stop offset=".4" stopColor="#eab268" />
        <stop offset="1" stopColor="#b9763c" />
      </linearGradient>
      <radialGradient id="codes-knob" cx=".34" cy=".25" r=".9">
        <stop offset="0" stopColor="#ffb3a9" />
        <stop offset=".5" stopColor="#ff6b6b" />
        <stop offset="1" stopColor="#c93656" />
      </radialGradient>
    </defs>
  </svg>
);
