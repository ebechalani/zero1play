import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { STEP, useGameLoop, usePress, useStageSize, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { arrive, lowest, newWorld, resettle, step, takeAway, type Sky, type World } from './fall.ts';
import type { Falling } from './logic.ts';
import { meadowPlan } from './room.ts';
import { Carrier, Grass, paintOf } from './toys.tsx';

/** What a game can do with the things that are on the screen. */
export interface MeadowHandle {
  /** The lowest thing that fits. */
  find(fits: (index: number) => boolean): number | undefined;
  /** Takes a thing away: it pops, and the next one may come. */
  take(index: number): void;
}

export interface MeadowProps {
  ref: Ref<MeadowHandle>;
  round: Falling;
  env: Pick<StageEnv, 'paused' | 'speed' | 'reducedMotion' | 'scale'>;
  api: Pick<StageApi, 'sfx' | 'sparkle'>;
  /** Width of a thing divided by its height. */
  aspect?: number;
  /** A thing that a hint is about. */
  marked?: number | null;
  /** Tells which things can be seen, the one that came first at the beginning. */
  onShown(indexes: number[]): void;
  /** Somebody touched a thing. */
  onTouch(index: number): void;
  labelOf(index: number): string;
  children(index: number): ReactNode;
}

interface Shown {
  index: number;
  isDown: boolean;
  /** On its way out. */
  isGone?: boolean;
}
/** Milliseconds for the last hop of a thing that was found. */
const POP = 380;

/** Sky and grass. Things come down slowly, land softly and wait. */
export function Meadow({ ref, round, env, api, aspect = 1, marked, onShown, onTouch, labelOf, children }: MeadowProps) {
  const field = useRef<HTMLDivElement>(null);
  const size = useStageSize(field);
  const plan = meadowPlan(size, round.together, aspect, env.scale);
  const sky = useMemo<Sky>(
    () => ({ lanes: plan.lanes, together: round.together, seconds: round.seconds, spots: round.spots, calm: env.reducedMotion }),
    [plan.lanes, round, env.reducedMotion],
  );
  const world = useRef<World>(null);
  world.current ??= newWorld();
  const elements = useRef(new Map<number, HTMLElement>());
  const [shown, setShown] = useState<Shown[]>([]);
  const isReady = size.width > 0;

  /** Brings the list of things up to date. It only changes when one comes, lands or goes. */
  const sync = () => {
    const { fallers } = world.current!;
    setShown((before) => [...before.filter(({ isGone }) => isGone), ...fallers.map(({ index, y }) => ({ index, isDown: y >= 1 }))].sort((a, b) => a.index - b.index));
    onShown(fallers.map(({ index }) => index).sort((a, b) => a - b));
  };
  const draw = () => {
    for (const { index, lane, y } of world.current!.fallers) {
      const element = elements.current.get(index);
      if (!element) continue;
      const inAir = env.reducedMotion || y >= 1 ? 0 : 1;
      const swing = Math.sin(y * round.seconds * 1.1 + index * 2) * inAir;
      // The swing never carries a thing out of the sky.
      const half = (plan.thing * aspect) / 2;
      const x = Math.max(half, Math.min(size.width - half, (lane + 0.5) * plan.lane + swing * plan.thing * 0.1));
      element.style.transform = `translate(${x}px, ${plan.top + y * (plan.ground - plan.top)}px) rotate(${swing * 5}deg)`;
    }
  };

  useLayoutEffect(() => {
    if (!isReady) return;
    resettle(world.current!, sky);
    arrive(world.current!, sky);
    sync();
  }, [isReady, sky]);
  useLayoutEffect(draw);

  /** Something changed since the last picture of the screen. */
  const news = useRef(false);
  useGameLoop({
    runs: isReady && !env.paused && !env.reducedMotion,
    speed: env.speed,
    step() {
      const before = world.current!.fallers.length;
      const landed = step(world.current!, sky, STEP);
      if (landed.length > 0) api.sfx('drop');
      if (landed.length > 0 || world.current!.fallers.length !== before) news.current = true;
    },
    draw() {
      if (news.current) sync();
      news.current = false;
      draw();
    },
  });

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useImperativeHandle(ref, () => ({
    find: (fits) => lowest(world.current!, fits)?.index,
    take(index) {
      api.sparkle(elements.current.get(index)?.querySelector('.ty-thing') ?? null);
      takeAway(world.current!, index);
      if (env.reducedMotion) arrive(world.current!, sky);
      else {
        setShown((before) => before.map((thing) => (thing.index === index ? { ...thing, isGone: true } : thing)));
        timers.current.push(setTimeout(() => setShown((before) => before.filter((thing) => thing.index !== index)), POP / env.speed));
      }
      sync();
    },
  }));

  return (
    <div ref={field} className="ty-meadow" style={{ '--thing': `${plan.thing}px`, '--aspect': aspect, '--grass': `${plan.grass}px`, '--fast': 1 / env.speed } as CSSProperties} dir="ltr">
      <Grass width={size.width} height={plan.grass} />
      {isReady &&
        shown.map(({ index, isDown, isGone }) => (
          <Falling
            key={index}
            hold={(element) => {
              if (element) elements.current.set(index, element);
              else elements.current.delete(index);
            }}
            index={index}
            carrier={round.carrier}
            isDown={isDown}
            isGone={isGone}
            isMarked={index === marked}
            label={labelOf(index)}
            onTouch={() => onTouch(index)}
          >
            {children(index)}
          </Falling>
        ))}
    </div>
  );
}

interface FallingProps extends Pick<Shown, 'index' | 'isDown' | 'isGone'> {
  hold(element: HTMLElement | null): void;
  carrier: Falling['carrier'];
  isMarked: boolean;
  label: string;
  onTouch(): void;
  children: ReactNode;
}

function Falling({ hold, index, carrier, isDown, isGone, isMarked, label, onTouch, children }: FallingProps) {
  const press = usePress<HTMLButtonElement>((button) => {
    if (isGone) return;
    onTouch();
    button.animate([{ transform: 'none' }, { transform: 'scale(1.12, 0.9)' }, { transform: 'translateY(-14%) scale(0.95, 1.06)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  });
  return (
    <span ref={hold} className="ty-falling" data-index={index}>
      <span className="z1-paint ty-arriving" data-paint={paintOf(index)} data-down={isDown || undefined} data-gone={isGone || undefined} data-marked={isMarked || undefined}>
        <Carrier kind={carrier} />
        <button type="button" className="ty-thing" aria-label={label} onMouseDown={(event) => event.preventDefault()} {...press}>
          {children}
        </button>
      </span>
    </span>
  );
}
