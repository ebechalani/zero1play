import { createContext, useContext, useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Confetti } from './pixi.ts';
import './effects.css';

export interface Effects {
  /** A burst of small Zeros and Ones on top of an element. */
  sparkle(target: Element | null, count?: number): void;
  /** Confetti over the whole screen. */
  celebrate(): void;
}

export const EffectsContext = createContext<Effects>({ sparkle: () => {}, celebrate: () => {} });
export const useCelebration = () => useContext(EffectsContext);

/**
 * Celebrations on top of a screen. Until they are loaded, on devices without WebGL, and
 * for people who prefer less movement, nothing is drawn: games never depend on them.
 * `colors` are those of the place, such as a world. Without them it is the whole toy box.
 */
export function useEffects(enabled: boolean, colors?: readonly string[] | null): { effects: Effects; layer: RefObject<HTMLDivElement | null> } {
  const layer = useRef<HTMLDivElement>(null);
  const confetti = useRef<Confetti | null>(null);
  const waiting = useRef(false);
  const paint = useRef(colors);
  paint.current = colors;

  useEffect(() => {
    const host = layer.current;
    if (!enabled || !host) return;
    let gone = false;
    const load = async () => {
      const { createConfetti } = await import('./pixi.ts');
      if (gone) return;
      const created = await createConfetti(host, () => paint.current);
      if (gone) return created.destroy();
      confetti.current = created;
      if (waiting.current) created.rain();
      waiting.current = false;
    };
    load().catch((error: unknown) => console.info('This device shows no confetti.', error));
    return () => {
      gone = true;
      confetti.current?.destroy();
      confetti.current = null;
    };
  }, [enabled]);

  const effects = useMemo<Effects>(
    () => ({
      sparkle(target, count) {
        const host = layer.current?.getBoundingClientRect();
        const box = target?.getBoundingClientRect();
        if (host && box) confetti.current?.burst(box.left + box.width / 2 - host.left, box.top + box.height / 2 - host.top, count);
      },
      celebrate() {
        // The end of a game is worth waiting for.
        if (confetti.current) confetti.current.rain();
        else waiting.current = true;
      },
    }),
    [],
  );
  return { effects, layer };
}

export function EffectsLayer({ ref }: { ref: RefObject<HTMLDivElement | null> }) {
  return <div ref={ref} className="zp-effects" aria-hidden />;
}
