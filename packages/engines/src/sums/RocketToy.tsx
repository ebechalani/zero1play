// The rocket: a One with a Zero as its window, and the friend looks out of it.
import { memo } from 'react';
import type { Expression } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';

const BODY = 'M80 6c30 22 44 58 44 98 0 34-8 62-18 82H54c-10-20-18-48-18-82C36 64 50 28 80 6Z';

export const Hull = () => (
  <svg viewBox="0 0 160 220" aria-hidden className="sm-hull">
    <defs>
      <linearGradient id="sm-hull-white" x1="0" y1="0" x2="1" y2="0.2">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.5" stopColor="#f3f6ff" />
        <stop offset="1" stopColor="#a9b9ea" />
      </linearGradient>
      <linearGradient id="sm-hull-coral" x1="0" y1="0" x2="1" y2="0.35">
        <stop offset="0" stopColor="#ffb3a9" />
        <stop offset="0.45" stopColor="#ff6b6b" />
        <stop offset="1" stopColor="#c93a56" />
      </linearGradient>
      <linearGradient id="sm-hull-yellow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffe89d" />
        <stop offset="0.5" stopColor="#fbbf24" />
        <stop offset="1" stopColor="#e07a16" />
      </linearGradient>
      <linearGradient id="sm-hull-slate" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#b7c4e6" />
        <stop offset="1" stopColor="#56639a" />
      </linearGradient>
      <clipPath id="sm-hull-body"><path d={BODY} /></clipPath>
    </defs>
    {/* The fins behind */}
    <path d="M40 116C14 128 4 152 6 190c0 8 8 11 14 6l32-24Z" fill="url(#sm-hull-coral)" />
    <path d="M120 116c26 12 36 36 34 74 0 8-8 11-14 6l-32-24Z" fill="#c93a56" />
    <path d="M16 150c2-9 8-17 16-22" stroke="#fff" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" fill="none" />
    {/* The engine */}
    <path d="M58 184h44l8 22c2 6-2 10-8 10H58c-6 0-10-4-8-10Z" fill="url(#sm-hull-slate)" />
    <ellipse cx="80" cy="212" rx="24" ry="5" fill="#2b3570" />
    <path d={BODY} fill="url(#sm-hull-white)" />
    <g clipPath="url(#sm-hull-body)">
      <path d="M30 0h100v46c-32 12-68 12-100 0Z" fill="url(#sm-hull-coral)" />
      <path d="M30 156c32 11 68 11 100 0v16c-32 11-68 11-100 0Z" fill="url(#sm-hull-yellow)" />
      {/* The shade on the right side */}
      <path d="M98 0h40v200H88c22-60 28-130 10-200Z" fill="#6938d9" opacity="0.12" />
    </g>
    <path d="M56 62c3-12 7-22 13-31" stroke="#fff" strokeOpacity="0.85" strokeWidth="7" strokeLinecap="round" fill="none" />
    {/* The middle fin */}
    <path d="M80 150c7 10 10 26 10 42 0 9-20 9-20 0 0-16 3-32 10-42Z" fill="url(#sm-hull-coral)" />
    {/* The window */}
    <circle cx="80" cy="99" r="35" fill="#c9620f" />
    <circle cx="80" cy="97" r="34" fill="url(#sm-hull-yellow)" />
    <circle cx="80" cy="97" r="26" fill="#27327c" />
    <path d="M56 84a28 28 0 0 1 13-13" stroke="#fff" strokeOpacity="0.8" strokeWidth="4.5" strokeLinecap="round" fill="none" />
  </svg>
);

const Glass = () => (
  <svg viewBox="0 0 160 220" aria-hidden className="sm-hull">
    <path d="M61 90a20 20 0 0 1 12-13" stroke="#fff" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" fill="none" />
  </svg>
);

const Flame = () => (
  <svg viewBox="0 0 60 110" aria-hidden className="sm-flame">
    <path d="M30 108C14 84 4 60 6 36 7 14 18 2 30 2s23 12 24 34c2 24-8 48-24 72Z" fill="#ff8a3d" />
    <path d="M30 84C20 66 14 50 15 34 16 18 22 8 30 8s14 10 15 26c1 16-5 32-15 50Z" fill="#fbbf24" />
    <path d="M30 58c-6-10-9-19-8-28 1-9 4-14 8-14s7 5 8 14c1 9-2 18-8 28Z" fill="#fff6d6" />
  </svg>
);

export interface RocketToyProps {
  friend: string;
  expression: Expression;
  /** `ready` on the ground, `flying`, `landed` on another one. */
  state: 'ready' | 'flying' | 'landed';
  /** Goes up with every stage it climbs, and with every cough: each time the picture of it begins again. */
  boost: number;
  cough: number;
  isStill: boolean;
}

export const RocketToy = memo(function RocketToy({ friend, expression, state, boost, cough, isStill }: RocketToyProps) {
  return (
    <span className="sm-rocket" data-state={state} data-still={isStill || undefined}>
      <span key={`boost${boost}`} className="sm-rocket-boost" data-on={boost > 0 || undefined}>
        <span key={cough} className="sm-rocket-body" data-cough={cough > 0 || undefined}>
          <Flame />
          <Hull />
          <span className="sm-window">
            <CharacterView id={friend} expression={expression} still={isStill} />
          </span>
          <Glass />
          {cough > 0 && (
            <span className="sm-puffs">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      </span>
    </span>
  );
});
