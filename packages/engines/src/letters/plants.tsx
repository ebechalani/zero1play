// What grows in the garden of the hidden word: made of circles and capsules, with light from the upper left.
import type { ReactNode } from 'react';

type Hue = readonly [light: string, base: string, deep: string];
const CORAL: Hue = ['#FFB3A9', '#FF6B6B', '#E0455A'];
const YELLOW: Hue = ['#FFE08A', '#FBBF24', '#F08C1A'];
const PURPLE: Hue = ['#CDB8FF', '#8B5CF6', '#6938D9'];
const PINK: Hue = ['#FFC9DF', '#FF8FBC', '#E45C99'];
const BLUE: Hue = ['#93B8FF', '#4C82F7', '#1B46B8'];
const ORANGE: Hue = ['#FFD0A1', '#FF9640', '#E66A1F'];

const around = (count: number, draw: (angle: number) => ReactNode) => Array.from({ length: count }, (_, i) => draw((360 / count) * i));
/** The middle of a blossom. */
const Heart = ({ r, hue }: { r: number; hue: Hue }) => (
  <>
    <circle r={r} fill={hue[2]} />
    <circle cx={-r * 0.08} cy={-r * 0.1} r={r * 0.88} fill={hue[1]} />
    <ellipse cx={-r * 0.32} cy={-r * 0.38} rx={r * 0.3} ry={r * 0.17} transform={`rotate(-32 ${-r * 0.32} ${-r * 0.38})`} fill="#fff" opacity=".75" />
  </>
);

/** Round petals. */
const Daisy = ({ hue, heart, petals }: { hue: Hue; heart: Hue; petals: number }) => (
  <>
    {around(petals, (angle) => <circle key={angle} cy="-14.5" r={petals > 6 ? 7.2 : 9.6} transform={`rotate(${angle})`} fill={angle > 80 && angle < 200 ? hue[2] : hue[1]} />)}
    {around(petals, (angle) => <circle key={angle} cy="-15.5" r={petals > 6 ? 4.6 : 6.4} transform={`rotate(${angle})`} fill={angle > 80 && angle < 200 ? hue[1] : hue[0]} />)}
    <Heart r={9} hue={heart} />
  </>
);
const Tulip = ({ hue }: { hue: Hue }) => (
  <>
    <path d="M-19-14C-21 8-12 18 0 18S21 8 19-14C14-13 9-9 6-4 4-12 2-17 0-21-2-17-4-12-6-4-9-9-14-13-19-14Z" fill={hue[2]} />
    <path d="M-19-14C-21 7-13 15-2 16 6 6 5-9 0-21-2-17-4-12-6-4-9-9-14-13-19-14Z" fill={hue[1]} />
    <path d="M-15-8c-1 10 2 16 7 18" fill="none" stroke={hue[0]} strokeWidth="4" strokeLinecap="round" />
  </>
);
/** Many slim petals in two rows. */
const Sun = ({ hue, heart }: { hue: Hue; heart: Hue }) => (
  <>
    {around(10, (angle) => <ellipse key={angle} cy="-16" rx="5" ry="9" transform={`rotate(${angle + 18})`} fill={hue[2]} />)}
    {around(10, (angle) => <ellipse key={angle} cy="-15" rx="4.8" ry="8.4" transform={`rotate(${angle})`} fill={hue[1]} />)}
    {around(3, (angle) => <ellipse key={angle} cy="-17" rx="2" ry="4.4" transform={`rotate(${angle / 3.4 - 58})`} fill={hue[0]} />)}
    <Heart r={10} hue={heart} />
  </>
);
/** A ball of small blossoms. */
const Ball = ({ hue }: { hue: Hue }) => (
  <>
    <circle r="20" fill={hue[2]} />
    <circle cx="-1.5" cy="-2" r="18" fill={hue[1]} />
    {[[-9, -9], [2, -12], [11, -4], [-13, 2], [-2, -1], [7, 6], [-6, 10]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.1" fill={hue[0]} />)}
  </>
);

const BLOOMS: ReactNode[] = [
  <Daisy key="0" hue={CORAL} heart={YELLOW} petals={8} />,
  <Tulip key="1" hue={PURPLE} />,
  <Sun key="2" hue={YELLOW} heart={ORANGE} />,
  <Daisy key="3" hue={PINK} heart={YELLOW} petals={5} />,
  <Ball key="4" hue={BLUE} />,
  <Tulip key="5" hue={ORANGE} />,
  <Daisy key="6" hue={PURPLE} heart={YELLOW} petals={6} />,
  <Sun key="7" hue={PINK} heart={YELLOW} />,
];

/** A flower that is as high as its box. Without its blossom it is a sprout that waits. */
export const Flower = ({ kind, isOpen }: { kind: number; isOpen: boolean }) => (
  <svg className="le-flower" viewBox="0 0 56 130" preserveAspectRatio="xMidYMax meet" data-open={isOpen || undefined} aria-hidden="true">
    <g className="le-sprout">
      <path d="M28 130v-13" stroke="#2E9E5B" strokeWidth="5" strokeLinecap="round" />
      <path d="M28 120c-9 1-15-4-16-12 9-1 15 4 16 12Z" fill="#5CC45A" />
      <path d="M28 118c0-9 6-14 15-14 0 9-6 14-15 14Z" fill="#8EDB72" />
    </g>
    <g className="le-stalk">
      <path d="M28 130C27 104 29 76 28 36" fill="none" stroke="#2E9E5B" strokeWidth="6" strokeLinecap="round" />
      <path d="M26.6 128C25.6 104 27.6 76 26.6 40" fill="none" stroke="#7BD468" strokeWidth="2" strokeLinecap="round" />
      <path d="M28 106C12 106 5 95 5 80c14 1 23 11 23 26Z" fill="#5CC45A" />
      <path d="M28 106C21 97 13 88 5 80c14 1 23 11 23 26Z" fill="#8EDB72" />
      <path d="M28 92c0-15 8-24 23-26 1 15-8 25-23 26Z" fill="#2E9E5B" />
      <path d="M28 92c6-9 14-18 23-26-15 2-23 11-23 26Z" fill="#5CC45A" />
      <g transform="translate(28 28)">
        <g className="le-bloom">{BLOOMS[kind % BLOOMS.length]}</g>
      </g>
    </g>
  </svg>
);

/** A small cloud of zeros. It never frowns: rain is good for flowers. */
export const Cloud = () => (
  <svg viewBox="0 0 100 66" aria-hidden="true">
    <path d="M22 62a18 18 0 0 1-3-35.700A24 24 0 0 1 64 17a21 21 0 0 1 21 12 17 17 0 0 1-5 33Z" fill="#8FA3DC" />
    <path d="M22 57a17 17 0 0 1-2-33A23 23 0 0 1 63 15a20 20 0 0 1 20 11c9 6 9 24-4 31Z" fill="#C6D3F5" />
    <path d="M24 46a14 14 0 0 1-1-22A22 22 0 0 1 60 14c-14 2-13 16-24 19-6 2-9 6-12 13Z" fill="#EEF3FF" />
    <circle cx="40" cy="38" r="3.200" fill="#3B4A86" />
    <circle cx="60" cy="38" r="3.200" fill="#3B4A86" />
    <path d="M45 44c3 3.500 7 3.500 10 0" fill="none" stroke="#3B4A86" strokeWidth="2.800" strokeLinecap="round" />
  </svg>
);
