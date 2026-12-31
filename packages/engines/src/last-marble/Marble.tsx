import type { CSSProperties } from 'react';

/** Light, base, deep, and the ribbon inside. */
const GLASS = [
  ['#A9D3FF', '#3D8BF2', '#1D4FC4', '#FFE27A'],
  ['#FFC1B0', '#FF7A5C', '#D13F31', '#FFFFFF'],
  ['#BDF0C4', '#3FBF6B', '#1C8248', '#FFF3A6'],
  ['#E0CBFF', '#9A6BF5', '#5E35C2', '#8FF0E4'],
  ['#B4F3EA', '#23BFB0', '#0E7F7F', '#FFC2D8'],
  ['#FFD0E2', '#F56FA4', '#BE3A74', '#FFFFFF'],
] as const;
const NIGHT = ['#A79DEB', '#5A4BBF', '#2C2374', '#7C6EDB'] as const;
const GOLD = ['#FFF4BF', '#FFCB3D', '#DE8A0C', '#FFE58A'] as const;

export type MarbleKind = 'glass' | 'sleepy' | 'golden';

const Sleeping = () => (
  <>
    <g fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round">
      <path d="M26 50Q34 58 42 50M58 50Q66 58 74 50" />
      <path d="M44 68Q50 73 56 68" />
    </g>
    <g className="lm-snore" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M70 26H84L70 40H84" />
      <path d="M88 8H98L88 18H98" strokeWidth="4" />
    </g>
  </>
);
const Awake = () => (
  <>
    <circle cx="34" cy="48" r="11" fill="#FFFFFF" />
    <circle cx="66" cy="48" r="11" fill="#FFFFFF" />
    <circle cx="35" cy="49" r="5.5" fill="#1E2A5A" />
    <circle cx="65" cy="49" r="5.5" fill="#1E2A5A" />
    <ellipse cx="50" cy="71" rx="7" ry="8" fill="#FFFFFF" />
  </>
);
const Star = () => <path d="M50 22L58.5 40.5L78.5 43L63.8 56.8L67.6 76.6L50 66.8L32.4 76.6L36.2 56.8L21.5 43L41.5 40.5Z" fill="#FFFFFF" stroke="#DE8A0C" strokeWidth="3" strokeLinejoin="round" />;

/** A glass marble with a ribbon inside, the one that sleeps, or the golden one. `number` says how many come along with it. */
export function Marble({ index, kind, number, isAwake }: { index: number; kind: MarbleKind; number?: string; isAwake?: boolean }) {
  const [light, base, deep, ribbon] = kind === 'sleepy' ? NIGHT : kind === 'golden' ? GOLD : GLASS[index % GLASS.length]!;
  return (
    <span className="lm-marble" data-kind={kind} style={{ '--light': light, '--base': base, '--deep': deep } as CSSProperties}>
      <span className="lm-glass">
        {/* A number stands on plain glass, where it is easier to read. */}
        {kind === 'glass' && number === undefined && (
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M34 9C76 30 82 68 58 92C38 72 30 38 34 9Z" fill={ribbon} opacity="0.92" />
            <path d="M43 18C68 38 70 64 58 84" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
          </svg>
        )}
      </span>
      {kind !== 'glass' && (
        <svg className="lm-face" viewBox="0 0 100 100" aria-hidden="true">
          {kind === 'golden' ? <Star /> : isAwake ? <Awake /> : <Sleeping />}
        </svg>
      )}
      {number !== undefined && <span className="lm-number">{number}</span>}
    </span>
  );
}
