// What comes down from the sky, drawn from circles and capsules.
import type { CSSProperties } from 'react';
import type { ToyColor } from '@zero1/ui';
import { useLocale } from '@zero1/i18n';
import type { Dots, Falling } from './logic.ts';

/** The colours that take turns. White letters or ink, both can be read. */
export const PAINTS: readonly ToyColor[] = ['coral', 'blue', 'yellow', 'purple', 'leaf', 'orange', 'turquoise', 'pink'];
export const paintOf = (index: number) => PAINTS[index % PAINTS.length];

/** Milliseconds from the sound of a right answer to the voice, so that they do not talk across each other. */
export const LANDING = 450;

/** Holds the thing below it. Its colours come from the paint around it. */
export function Carrier({ kind }: { kind: Falling['carrier'] }) {
  return (
    <svg className="ty-carrier" data-kind={kind} viewBox="0 0 120 100" preserveAspectRatio="xMidYMax meet" aria-hidden>
      {kind === 'parachute' && (
        <>
          <path d="M8 50 44 99M43 52 53 99M77 52 67 99M112 50 76 99" className="ty-line" />
          <path d="M4 50C4 20 28 3 60 3s56 17 56 47c-4-7-14-9-21-6-3 2-5 4-6 7-4-8-15-10-22-7-3 1-6 4-7 7-1-3-4-6-7-7-7-3-18-1-22 7-1-3-3-5-6-7-7-3-17-1-21 6Z" fill="var(--base)" />
          <path d="M60 3c-18 0-30 18-31 48 4-8 15-10 22-7 3 1 6 4 7 7V3Z" fill="var(--light)" />
          <path d="M60 3c18 0 30 18 31 48 1-3-1-5-4-7-7-3-18-1-22 7-1-3-2-5-5-7V3Z" fill="var(--color-white)" opacity="0.85" />
          <path d="M116 50C116 26 100 8 76 4c20 9 28 25 29 41 5 0 9 2 11 5Z" fill="var(--deep)" opacity="0.55" />
          <ellipse cx="32" cy="17" rx="10" ry="4.5" fill="#fff" opacity="0.8" transform="rotate(-34 32 17)" />
        </>
      )}
      {kind === 'balloon' && (
        <>
          <path d="M60 77c-6 7 6 13 0 22" className="ty-line" />
          <path d="m53 81 7-9 7 9q-7 4-14 0Z" fill="var(--deep)" />
          <path d="M60 2c21 0 34 15 34 35S78 76 60 76 26 57 26 37 39 2 60 2Z" fill="var(--base)" />
          <path d="M60 76c18 0 34-19 34-39 0-12-5-22-13-28 4 8 6 15 5 24-2 20-16 36-38 41q6 2 12 2Z" fill="var(--deep)" opacity="0.6" />
          <path d="M34 31c1-9 6-16 14-20" stroke="var(--light)" strokeWidth="9" strokeLinecap="round" fill="none" />
          <ellipse cx="42" cy="20" rx="8" ry="4" fill="#fff" opacity="0.85" transform="rotate(-42 42 20)" />
        </>
      )}
      {kind === 'leaf' && (
        <>
          <path d="M62 44c-6 18 2 38-2 55" stroke="var(--color-leaf-deep)" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M5 47C12 16 40 2 66 4c24 2 42 17 50 43-20 10-38 14-58 13C36 60 19 56 5 47Z" fill="var(--color-leaf)" />
          <path d="M5 47c14 9 31 13 53 13 20 1 38-3 58-13-22 3-38 4-58 3-20 0-34-1-53-3Z" fill="var(--color-leaf-deep)" />
          <path d="M18 43c22-3 60-3 84 0M44 42 34 24M44 42 60 18M74 41 68 20M74 41 90 26" stroke="var(--color-leaf-light)" strokeWidth="4" strokeLinecap="round" fill="none" />
          <ellipse cx="36" cy="15" rx="9" ry="3.5" fill="#fff" opacity="0.75" transform="rotate(-24 36 15)" />
        </>
      )}
    </svg>
  );
}

/** A long piece of meadow. Tufts and flowers grow along its edge, as many as fit. */
export function Grass({ width, height }: { width: number; height: number }) {
  const size = height * 0.9;
  const count = Math.max(0, Math.floor(width / (size * 1.5)));
  return (
    <span className="ty-grass" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        // Not in rank and file, but always in the same places.
        const x = ((i + 0.5 + Math.sin(i * 5.3) * 0.28) / count) * 100;
        const middle = Math.abs(x - 50) / 50;
        return (
          <svg key={i} viewBox="0 0 60 60" style={{ left: `${x}%`, width: size, top: `${8 + middle ** 3 * 26 + (i % 3) * 7}%` }}>
            <path d="M12 60C10 46 6 40 1 34c11 2 17 9 20 17 0-13 2-22 8-31 5 10 6 20 5 31 4-8 10-14 20-16-6 7-9 14-10 25Z" fill="var(--color-leaf-deep)" />
            <path d="M20 60c-2-9-5-15-10-20 8 3 12 9 14 15 0-10 1-17 5-25 3 9 3 16 2 25 3-7 7-11 13-14-4 6-6 11-7 19Z" fill="var(--color-leaf)" />
            {i % 2 === 0 && (
              <g className="z1-paint" data-paint={PAINTS[(i * 3) % PAINTS.length]} transform={`translate(${i % 4 === 0 ? 42 : 16} 22)`}>
                <path d="M0 4c-1 12 0 22-2 34" stroke="var(--color-leaf-deep)" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                {[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-7" r="6.2" fill={turn > 200 ? 'var(--light)' : 'var(--base)'} transform={`rotate(${turn})`} />)}
                <circle r="4.6" fill="#fff6cf" />
              </g>
            )}
          </svg>
        );
      })}
    </span>
  );
}

/** A letter on a round toy. */
export const LetterCoin = ({ sign }: { sign: string }) => (
  <span className="ty-coin">
    <b data-small={sign.toLowerCase() === sign && sign.toUpperCase() !== sign ? '' : undefined}>{sign}</b>
  </span>
);

/** Where the dots of a die lie: columns and rows from 1 to 3. */
const PLACES: Record<number, string[]> = {
  0: [], 1: ['22'], 2: ['31', '13'], 3: ['31', '22', '13'], 4: ['11', '31', '13', '33'], 5: ['11', '31', '22', '13', '33'], 6: ['11', '31', '12', '32', '13', '33'],
};

/** One or two dice, or a domino. `counted` dots carry their number, one after the other. */
export function DiceToy({ dice: { kind, dots }, counted = 0 }: { dice: Dots; counted?: number }) {
  const { n } = useLocale();
  return (
    <span className="ty-dice" data-kind={kind} dir="ltr">
      {dots.map((value, side) => (
        <span key={side} className="ty-die">
          {PLACES[value].map((place, i) => {
            const number = i + 1 + (side === 1 ? dots[0] : 0);
            return (
              <i key={place} data-counted={number <= counted || undefined} style={{ gridArea: `${place[1]} / ${place[0]}` } as CSSProperties}>
                {number <= counted ? n(number) : null}
              </i>
            );
          })}
        </span>
      ))}
    </span>
  );
}
