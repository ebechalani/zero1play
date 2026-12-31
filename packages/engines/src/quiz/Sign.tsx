// A sign for every class of words, so that "verb" is more than a strange word: somebody who runs, a toy, a pot of paint.
import type { ReactNode } from 'react';
import type { ToyColor } from '@zero1/ui';
import type { WordClass } from './classes.ts';

export const TONES: Record<WordClass, ToyColor> = { noun: 'blue', verb: 'coral', adjective: 'purple', pronoun: 'yellow', article: 'turquoise', adverb: 'orange', particle: 'leaf' };

const PAINTS: Record<WordClass, readonly [light: string, base: string, deep: string]> = {
  noun: ['#93B8FF', '#2563EB', '#1B46B8'],
  verb: ['#FFB3A9', '#FF6B6B', '#E0455A'],
  adjective: ['#CDB8FF', '#8B5CF6', '#6938D9'],
  pronoun: ['#FFE08A', '#FBBF24', '#F08C1A'],
  article: ['#7DE8DA', '#14B8A6', '#0E8F86'],
  adverb: ['#FFD0A1', '#FF9640', '#E66A1F'],
  particle: ['#B7E77B', '#5CC45A', '#2E9E5B'],
};

const line = { fill: 'none', stroke: '#FFFFFF', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const DRAWINGS: Record<WordClass, ReactNode> = {
  // A house: something that has a name.
  noun: (
    <>
      <path d="M13 32 32 15l19 17v15a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
      <rect x="27" y="36" width="10" height="16" rx="5" fill="#1B46B8" />
    </>
  ),
  // Somebody who runs.
  verb: (
    <>
      <circle cx="39" cy="15.5" r="5.6" fill="#FFFFFF" />
      <path d="M35 26 28 37l8 6-3 10M28 37l-5 7H14M35 26l-9-1-6 6M35 26l6 6 7-2" {...line} strokeWidth="5.6" />
    </>
  ),
  // A brush with paint.
  adjective: (
    <>
      <path d="M46 14 32 32" {...line} strokeWidth="7" />
      <path d="M29 30c-8 0-11 6-11 12 0 3-2 5-5 6 8 5 22 2 23-9 0-5-3-9-7-9Z" fill="#FFE08A" />
      <circle cx="46" cy="42" r="4" fill="#FFFFFF" />
      <circle cx="43" cy="52" r="2.6" fill="#FFFFFF" />
    </>
  ),
  // Somebody without a name.
  pronoun: (
    <>
      <circle cx="32" cy="23" r="9" fill="#FFFFFF" />
      <path d="M15 51c0-11 7-17 17-17s17 6 17 17Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
      <path d="M29.6 20.8a2.8 2.8 0 1 1 4 2.6c-1.2.5-1.6 1.1-1.6 2" {...line} stroke="#C9620F" strokeWidth="2" />
      <circle cx="32" cy="28.4" r="1.3" fill="#C9620F" />
    </>
  ),
  // A small one goes ahead of a big one.
  article: (
    <>
      <circle cx="17" cy="40" r="6" fill="#FFE08A" />
      <rect x="28" y="22" width="24" height="25" rx="8" fill="#FFFFFF" />
      <path d="M12 53h40" {...line} strokeWidth="3.6" />
    </>
  ),
  // A clock in a hurry.
  adverb: (
    <>
      <circle cx="37" cy="33" r="16" fill="#FFFFFF" />
      <path d="M37 24v9l6 4" {...line} stroke="#B0441A" strokeWidth="4" />
      <path d="M8 24h9M6 33h10M8 42h9" {...line} strokeWidth="4" />
    </>
  ),
  // A bridge between two words.
  particle: (
    <>
      <path d="M14 42c4-18 32-18 36 0" {...line} strokeWidth="6" />
      <circle cx="14" cy="43" r="7.5" fill="#FFFFFF" />
      <circle cx="50" cy="43" r="7.5" fill="#FFFFFF" />
      <circle cx="32" cy="17.5" r="4" fill="#FFE08A" />
    </>
  ),
};

export function ClassSign({ kind, size }: { kind: WordClass; size: number }) {
  const [light, base, deep] = PAINTS[kind];
  const id = `quiz-sign-${kind}`;
  return (
    <svg viewBox="0 0 64 66" width={size} height={size} className="quiz-sign" aria-hidden>
      <radialGradient id={id} cx="0.34" cy="0.26" r="0.85">
        <stop offset="0" stopColor={light} />
        <stop offset="0.55" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
      <circle cx="32" cy="35" r="30.5" fill={deep} />
      <circle cx="32" cy="32" r="31" fill={`url(#${id})`} />
      {DRAWINGS[kind]}
      <ellipse cx="17" cy="11.5" rx="7" ry="3.4" transform="rotate(-34 17 11.5)" fill="#FFFFFF" opacity="0.62" />
    </svg>
  );
}
