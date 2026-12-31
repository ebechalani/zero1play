// What lies on the pans: weights of soft vinyl, parcels with a bow, and things from the library.
import { useId, type CSSProperties } from 'react';
import type { Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import type { Load } from './rounds.ts';
import { LARGE, type Unit } from './units.ts';
import type { WeightWords } from './words.ts';
import './pieces.css';

type Look = readonly [light: string, base: string, deep: string, shade: string];
const LOOKS: Record<string, Look> = {
  coral: ['#ffc9c1', '#ff7f7a', '#de4a5c', '#9c2650'],
  orange: ['#ffdcb8', '#ffa556', '#e9742a', '#a8451a'],
  yellow: ['#ffeeb0', '#ffc93f', '#ee921a', '#a85a0c'],
  leaf: ['#d6f2a8', '#77d066', '#37a35b', '#1b7053'],
  turquoise: ['#b2f3ea', '#35ccba', '#0f9589', '#0a626c'],
  blue: ['#c3d8ff', '#5e92ff', '#2857d0', '#1c3390'],
  purple: ['#e2d4ff', '#a37cfa', '#7143dd', '#45249a'],
  pink: ['#ffd9e9', '#ff9ac4', '#e2609d', '#9f3575'],
  iron: ['#c9d5f7', '#7d90cb', '#4d5fa3', '#2f3c78'],
  gold: ['#fff0b0', '#ffcf4d', '#e79a1b', '#a8610a'],
  copper: ['#ffd2ac', '#f0935a', '#c8612c', '#8f3d17'],
};
const COLORS = ['coral', 'orange', 'yellow', 'leaf', 'turquoise', 'blue', 'purple', 'pink'] as const;

/** Real weights are iron, brass and copper. Those with plain numbers have the colours of the toy box. */
function lookOf(value: number, unit: Unit): Look {
  if (unit === 'plain') return LOOKS[COLORS[(value <= 10 ? value - 1 : Math.floor(value / 5) + value) % COLORS.length]];
  if (value >= LARGE[unit]) return LOOKS.iron;
  return value >= LARGE[unit] / 10 ? LOOKS.gold : LOOKS.copper;
}

export interface WeightProps {
  value: number;
  unit: Unit;
  words: Pick<WeightWords, 'onWeight'>;
  /** From 0 for the lightest weight of the round to 1 for the heaviest. */
  share: number;
}

/** A One with a Zero on top: that is what a weight looks like. */
export function Weight({ value, unit, words, share }: WeightProps) {
  const [light, base, deep, shade] = lookOf(value, unit);
  const { number, sign } = words.onWeight(value);
  const style = { '--light': light, '--base': base, '--deep': deep, '--shade': shade, '--grow': 0.84 + 0.16 * share, '--digits': Math.max(1.6, number.length) } as CSSProperties;
  return (
    <span className="scales-weight" style={style} aria-hidden>
      <span className="scales-knob" />
      <span className="scales-body">
        <span className="scales-plate" data-sign={sign || undefined}>
          <b>{number}</b>
          {sign && <small data-long={sign.length > 2 || undefined}>{sign}</small>}
        </span>
      </span>
    </span>
  );
}

const PAPERS = [
  ['#ffd0a1', '#ff9640', '#e66a1f', '#7de8da', '#14b8a6', '#0e8f86'],
  ['#cdb8ff', '#8b5cf6', '#6938d9', '#ffe08a', '#fbbf24', '#f08c1a'],
  ['#93b8ff', '#3f7bf2', '#1b46b8', '#ffc9df', '#ff8fbc', '#e45c99'],
  ['#ffb3a9', '#ff6b6b', '#e0455a', '#fff6dd', '#ffe08a', '#f0b52f'],
  ['#b7e77b', '#5cc45a', '#2e9e5b', '#ffd0a1', '#ff9640', '#e66a1f'],
] as const;

/** A parcel with a ribbon. Nobody knows yet how heavy it is. */
export function Parcel({ paper, label, isKnown }: { paper: number; label: string; isKnown: boolean }) {
  const id = useId();
  const [light, base, deep, ribbon, band, fold] = PAPERS[paper % PAPERS.length];
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <span className="scales-parcel" aria-hidden>
      <svg viewBox="0 0 120 108">
        <defs>
          <linearGradient id={`${id}front`} x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor={light} /><stop offset="0.45" stopColor={base} /><stop offset="1" stopColor={deep} /></linearGradient>
          <linearGradient id={`${id}lid`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={light} /><stop offset="0.7" stopColor={base} /></linearGradient>
          <linearGradient id={`${id}band`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={ribbon} /><stop offset="0.6" stopColor={band} /><stop offset="1" stopColor={fold} /></linearGradient>
          <radialGradient id={`${id}bow`} cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor={ribbon} /><stop offset="0.6" stopColor={band} /><stop offset="1" stopColor={fold} /></radialGradient>
        </defs>
        <rect x="10" y="42" width="100" height="66" rx="11" fill={url('front')} />
        <path d="M10 97a11 11 0 0 0 11 11h78a11 11 0 0 0 11-11V60c-4 26-26 38-100 37Z" fill={deep} opacity="0.55" />
        <rect x="51" y="42" width="18" height="66" fill={url('band')} />
        <path d="M10 50h100v6H10Z" fill={deep} opacity="0.4" />
        <rect x="4" y="28" width="112" height="24" rx="9" fill={url('lid')} />
        <rect x="49" y="28" width="22" height="24" rx="2" fill={url('band')} />
        <rect x="12" y="32" width="28" height="5" rx="2.5" fill="#fff" opacity="0.65" />
        <g strokeWidth="8" fill="none" stroke={url('bow')}>
          <ellipse cx="44" cy="18" rx="13" ry="9" transform="rotate(18 44 18)" />
          <ellipse cx="76" cy="18" rx="13" ry="9" transform="rotate(-18 76 18)" />
        </g>
        <circle cx="60" cy="23" r="8" fill={url('bow')} />
        <ellipse cx="57" cy="20" rx="2.6" ry="1.8" fill="#fff" opacity="0.8" />
      </svg>
      <span className="scales-tag" data-known={isKnown || undefined} style={{ '--digits': Math.max(2, label.length) } as CSSProperties}><b>{label}</b></span>
    </span>
  );
}

/** The lightest things of a task are a little smaller. */
export const Thing = ({ resource, isLight = false }: { resource: Resource | undefined; isLight?: boolean }) => (
  <span className="scales-thing" data-light={isLight || undefined}><Picture resource={resource} alt="" className="scales-picture" /></span>
);

/** How heavy a weight looks among the others of its round. */
export function shareOf(value: number, loads: readonly Load[]): number {
  const values = loads.map((load) => Math.log(load.value));
  const [least, most] = [Math.min(...values), Math.max(...values)];
  return most > least ? (Math.log(value) - least) / (most - least) : 1;
}
