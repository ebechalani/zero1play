// The paint on the palette as it can be seen: it lands, spreads, swirls and runs together. The numbers change
// for every picture of the screen, so they live in a ref and go straight to the canvas.
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { mixPaint, only, dropsIn, type Paint, type Recipe } from './pigments.ts';
import { drawPool, type Blob } from './pool.ts';

/** Milliseconds. */
const SPREADING = 260;
const STIRRING = 1050;
const WIPING = 280;
/** Two turns and a little: more would look like a machine. */
const TURNS = 4.4;
/** A pixel of the canvas may be a little bigger than one of the screen: paint is soft. */
const MOST_PIXELS = 72_000;

interface Fresh { paint: Paint; size: number }

export interface PoolView {
  /** Shows this, at once. */
  show(mixed: Recipe, fresh: readonly Paint[]): void;
  /** One more drop has landed. */
  land(paint: Paint): void;
  /** The finger goes around by so many radians. True when that was enough. */
  turn(by: number): boolean;
  /** The spoon goes around by itself, from wherever the finger has left it. */
  stir(done: () => void): void;
  wipe(): void;
}

export function usePool(canvas: RefObject<HTMLCanvasElement | null>, spoon: RefObject<HTMLElement | null>, { room, width, height, speed, isCalm }: { room: number; width: number; height: number; speed: number; isCalm: boolean }): PoolView {
  const world = useRef({ mixed: [0, 0, 0, 0, 0] as Recipe, fresh: [] as Fresh[], stirred: 0, turned: 0, fading: 0, frame: 0 });

  const draw = () => {
    const element = canvas.current;
    if (!element || element.width === 0) return;
    const context = element.getContext('2d')!;
    const { mixed, fresh, stirred, turned, fading } = world.current;
    const all = fresh.reduce((sum, { paint }) => sum.map((drops, i) => drops + only(paint)[i]), [...mixed]);
    const image = context.createImageData(element.width, element.height);
    drawPool(image, { blobs: blobsOf(mixed, fresh, room), mixed: mixPaint(all), stirred, turned });
    context.putImageData(image, 0, 0);
    element.style.opacity = String(1 - fading);
    if (spoon.current) {
      const angle = turned * 0.75 - 0.6;
      const reach = Math.min(1, turned) * (1 - Math.max(0, stirred - 0.85) / 0.15);
      spoon.current.style.transform = `translate(${(Math.cos(angle) * 0.2 - 0.32) * reach * width}px, ${(Math.sin(angle) * 0.2 + 0.18) * reach * height}px) rotate(${Math.sin(angle) * 9 * reach}deg)`;
    }
  };
  const latest = useRef(draw);
  useLayoutEffect(() => {
    latest.current = draw;
  });
  useLayoutEffect(() => {
    if (width > 0 && canvas.current) {
      const zoom = Math.min(1.5, Math.sqrt(MOST_PIXELS / (width * height)));
      canvas.current.width = Math.round(width * zoom);
      canvas.current.height = Math.round(height * zoom);
      latest.current();
    }
  }, [canvas, width, height]);
  useEffect(() => {
    const it = world.current;
    return () => cancelAnimationFrame(it.frame);
  }, []);

  return useMemo(() => {
    const it = world.current;
    /** Runs `change` with a share from 0 to 1. Only one thing happens at a time; what was going on jumps to its end. */
    let finish = () => {};
    const run = (duration: number, change: (share: number) => void, done = () => {}) => {
      finish();
      const end = () => {
        cancelAnimationFrame(it.frame);
        finish = () => {};
        change(1);
        latest.current();
        done();
      };
      if (isCalm) return end();
      finish = end;
      const start = performance.now();
      const tick = (now: number) => {
        const share = Math.max(0, now - start) / (duration / speed);
        if (share >= 1) return end();
        change(share);
        latest.current();
        it.frame = requestAnimationFrame(tick);
      };
      it.frame = requestAnimationFrame(tick);
    };
    const rest = () => Object.assign(it, { stirred: 0, turned: 0, fading: 0 });
    return {
      show(mixed, fresh) {
        finish();
        Object.assign(rest(), { mixed, fresh: fresh.map((paint) => ({ paint, size: 1 })) });
        latest.current();
      },
      land(paint) {
        finish();
        const drop = { paint, size: 0 };
        it.fresh = [...it.fresh, drop];
        // It spreads a little too far and draws back.
        run(SPREADING, (share) => (drop.size = 1 + 1.9 * (share - 1) ** 3 + 0.9 * (share - 1) ** 2));
      },
      turn(by) {
        it.turned = Math.min(TURNS, it.turned + Math.abs(by) * 0.8);
        it.stirred = it.turned / TURNS;
        latest.current();
        return it.stirred >= 1;
      },
      stir(done) {
        finish();
        const from = it.stirred;
        // Never quite 0: a finger may have done all of it.
        run(Math.max(1, STIRRING * (1 - from)), (share) => {
          const eased = share * share * (3 - 2 * share);
          it.stirred = from + (1 - from) * eased;
          it.turned = TURNS * it.stirred;
        }, () => {
          it.mixed = it.fresh.reduce((sum, { paint }) => sum.map((drops, i) => drops + only(paint)[i]), [...it.mixed]);
          it.fresh = [];
          rest();
          latest.current();
          done();
        });
      },
      wipe() {
        finish();
        run(WIPING, (share) => (it.fading = share), () => {
          Object.assign(rest(), { mixed: [0, 0, 0, 0, 0], fresh: [] });
          latest.current();
        });
      },
    };
  }, [speed, isCalm]);
}

const sizeIn = (room: number) => Math.min(0.42, 0.82 / Math.sqrt(room));

/** Where the next single drop lies, when so many drops are mixed already: in the middle of the well is 0, at its edge 1. */
export function placeOf(mixed: number, index: number, room: number): { x: number; y: number } {
  if (room === 2) return { x: index === 0 && mixed === 0 ? -0.34 : 0.34, y: 0 };
  const size = sizeIn(room);
  const far = mixed > 0 ? Math.min(0.9 - size, size * (Math.sqrt(mixed) + 0.5)) : 0.62 * Math.sqrt((index + 0.4) / (room - 0.6));
  const angle = index * 2.39996 + 2.2;
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
}

/** What is mixed lies in the middle, and new drops around it. Every drop keeps its place while others come. */
function blobsOf(mixed: Recipe, fresh: readonly Fresh[], room: number): Blob[] {
  const [size, old] = [sizeIn(room), dropsIn(mixed)];
  const middle: Blob[] = old > 0 ? [{ x: 0, y: 0, size: size * Math.sqrt(old), color: mixPaint(mixed) }] : [];
  return [...middle, ...fresh.map((drop, i) => ({ ...placeOf(old, i, room), size: Math.max(0.001, size * drop.size), color: mixPaint(only(drop.paint)) }))];
}
