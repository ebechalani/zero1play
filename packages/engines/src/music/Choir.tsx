import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { lookOf, NoteSign } from '../kit/music/index.ts';

/** A number for everybody who sings. */
export type Singing = Readonly<Record<number, number | undefined>>;

/** So long a mouth stays open. */
const SONG = 480;

/** Which of them sing now. */
export function useSingers() {
  const [singing, setSinging] = useState<Singing>({});
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    const all = timers.current;
    return () => Object.values(all).forEach(clearTimeout);
  }, []);
  const sing = useCallback((pitch: number) => {
    clearTimeout(timers.current[pitch]);
    // The number is new every time, so that somebody who sings twice hops twice.
    setSinging((before) => ({ ...before, [pitch]: (before[pitch] ?? 0) + 1 }));
    timers.current[pitch] = setTimeout(() => setSinging((before) => ({ ...before, [pitch]: undefined })), SONG);
  }, []);
  return { singing, sing };
}

interface ChoirProps {
  pitches: readonly number[];
  singing: Singing;
  /** They stand on two steps, and are much bigger. */
  inTwoRows: boolean;
  onPlay(pitch: number): void;
}

/** Round singers, each above its key. The lower the voice, the bigger the singer. */
export function Choir({ pitches, singing, inTwoRows, onPlay }: ChoirProps) {
  const touch = (event: PointerEvent<HTMLElement>) => {
    const singer = (event.target as HTMLElement).closest<HTMLElement>('[data-singer]');
    if (singer) onPlay(Number(singer.dataset.singer));
  };
  return (
    // The keys below say the same, so nobody has to hear of the singers as well.
    <div className="mu-choir" data-steps={inTwoRows || undefined} dir="ltr" aria-hidden="true" onPointerDown={touch}>
      {pitches.map((pitch, index) => {
        const { paint, sign } = lookOf(pitch);
        const isSinging = singing[pitch] !== undefined;
        return (
          <span key={pitch} className="mu-singer z1-paint" data-singer={pitch} data-paint={paint} data-sings={isSinging || undefined} style={{ '--size': 1 - index * (inTwoRows ? 0.03 : 0.05) } as CSSProperties}>
            {isSinging && (
              <span key={singing[pitch]} className="mu-float">
                <NoteSign name={sign} />
              </span>
            )}
            <svg viewBox="0 0 100 100">
              <ellipse cx="50" cy="96" rx="34" ry="5" fill="#1E2A5A" opacity=".16" />
              <circle cx="50" cy="50" r="46" fill="var(--deep)" />
              <path d="M50 4a46 46 0 0 1 43 62A46 46 0 0 1 7 66 46 46 0 0 1 50 4Z" fill="var(--base)" />
              <path d="M22 27c5-8 12-13 21-15" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".85" />
              <g className="mu-face">
                {isSinging ? (
                  <path d="M25 46q8-9 16 0M59 46q8-9 16 0" fill="none" stroke="#1E2A5A" strokeWidth="5.5" strokeLinecap="round" />
                ) : (
                  <>
                    <path d="M33 43v5M67 43v5" stroke="#1E2A5A" strokeWidth="11" strokeLinecap="round" />
                    <path d="M31 42h.1M65 42h.1" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
                  </>
                )}
                <path d="M20 59h.1M80 59h.1" stroke="#FF6B6B" strokeWidth="12" strokeLinecap="round" opacity=".55" />
                {isSinging ? (
                  <>
                    <ellipse cx="50" cy="69" rx="13" ry="16" fill="#7A1F45" />
                    <path d="M40 78c4-5 16-5 20 0-4 9-16 9-20 0Z" fill="#FF8FA0" />
                  </>
                ) : (
                  <path d="M41 64q9 9 18 0" fill="none" stroke="#1E2A5A" strokeWidth="5.5" strokeLinecap="round" />
                )}
              </g>
            </svg>
          </span>
        );
      })}
    </div>
  );
}
