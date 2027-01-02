import { useEffectEvent, useLayoutEffect } from 'react';

/** Seconds of one step. A game with a ball or a boat behaves the same on every machine, however fast that is. */
export const STEP = 1 / 120;
/** After a break of the browser nothing jumps across the screen. */
const LONGEST = 0.1;

export interface GameLoop {
  /** Only while this is true. A good value is `!env.paused && !env.reveal && !isSolved`. */
  runs: boolean;
  /** `env.speed`. */
  speed?: number;
  /** Moves the world on by `STEP` seconds. It keeps its numbers in a ref, because this happens 120 times a second. */
  step(): void;
  /** Shows the world, once for every picture of the screen: writes `style.transform` of a few elements. */
  draw(): void;
}

/** The clock of games in which something moves by itself. */
export function useGameLoop({ runs, speed = 1, step, draw }: GameLoop): void {
  const doStep = useEffectEvent(step);
  const doDraw = useEffectEvent(draw);
  // The clock stops together with the game. An effect would stop it a moment later, and it would draw on a stage that is gone.
  useLayoutEffect(() => {
    if (!runs) return;
    let last = performance.now();
    let left = 0;
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      left += Math.min(LONGEST, Math.max(0, now - last) / 1000) * speed;
      last = now;
      for (; left >= STEP; left -= STEP) doStep();
      doDraw();
      frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [runs, speed]);
}
