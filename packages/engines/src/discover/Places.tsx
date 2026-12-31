// The places in which everything waits to be touched: a meadow, the sky, a map and a fence.
import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { Caption, FitText, STEP, useGameLoop, usePress, useScene, type Size, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { LANDS, MAP } from './earth.ts';
import { atlas, fence, meadow, sky, type Spot } from './layout.ts';
import { HOMES } from './orchestra.ts';
import { COLOURS, type ColourId, type InstrumentId, type SkyId, type Topic } from './pools.ts';
import { Sign } from './Sign.tsx';
import { S } from './strings.ts';
import { Thing, wordOf } from './Thing.tsx';

export interface PlaceProps {
  topic: Topic;
  things: string[];
  visited: ReadonlySet<string>;
  /** The one that invites. */
  next: string | undefined;
  /** Somebody asked for help, so the next one glows. */
  isHelped: boolean;
  room: Size;
  env: StageEnv;
  /** Something in front of it has the attention. */
  isBehind: boolean;
  onOpen(id: string, button: HTMLElement): void;
}

/** Names need so much room to be read. */
const READABLE = 82;

function useSpots({ topic, visited, next, isHelped, env, onOpen, isBehind }: PlaceProps) {
  const t = useT();
  /** One thing to touch, with its name when it is known. */
  return function Spotted({ id, spot, className, style, children, hasName = true }: { id: string; spot: Spot; className?: string; style?: CSSProperties; children: ReactNode; hasName?: boolean }) {
    const press = usePress<HTMLButtonElement>((button) => onOpen(id, button));
    const name = t(wordOf(topic, id, env.resource));
    const isKnown = visited.has(id) || env.reveal || env.showWords;
    return (
      <button
        type="button"
        data-thing={id}
        data-visited={visited.has(id) || undefined}
        data-next={(id === next && !isBehind && !env.reveal) || undefined}
        data-helped={(id === next && isHelped) || undefined}
        tabIndex={isBehind ? -1 : undefined}
        aria-label={visited.has(id) ? t(S.visited, { name }) : name}
        className={cx('di-thing', className)}
        style={{ '--size': `${spot.size}px`, left: spot.x, top: spot.y, ...style } as CSSProperties}
        {...press}
      >
        {children}
        {hasName && isKnown && spot.size >= READABLE && (
          <span className="di-name" aria-hidden="true">
            <Caption style={{ fontSize: 'inherit' }}>{name}</Caption>
          </span>
        )}
      </button>
    );
  };
}

/* ---------- Pictures stand on little stages ---------- */

export function Meadow(props: PlaceProps) {
  const { things, room, env } = props;
  const spots = useMemo(() => meadow(things.length, room, env.scale), [things.length, room, env.scale]);
  const spotted = useSpots(props);
  return things.map((id, i) => (
    <Item key={id} as={spotted} id={id} spot={spots[i]} className="di-stand">
      <span className="di-base" />
      <span className="di-figure">
        <Thing topic={props.topic} id={id} resource={env.resource} />
      </span>
    </Item>
  ));
}

type Spotted = ReturnType<typeof useSpots>;
/** Calls the drawing of a place as an ordinary function, so that a new render never begins it afresh. */
const Item = ({ as: Draw, ...rest }: { as: Spotted } & Parameters<Spotted>[0]) => Draw(rest);

/* ---------- The solar system ---------- */

/** So far the planets drift to both sides on their orbits, in radians. */
const DRIFT = 0.035;

export function SolarSystem(props: PlaceProps) {
  const { things, room, env, isBehind } = props;
  const { dark } = useScene();
  const box = useRef<HTMLDivElement>(null);
  const plan = useMemo(() => sky(room, things.includes('pluto')), [room, things]);
  const time = useRef(0);
  const spotted = useSpots(props);

  useGameLoop({
    runs: !env.reducedMotion && !isBehind && !env.paused,
    speed: env.speed,
    step: () => void (time.current += STEP),
    draw: () => {
      const { sun, planets, moon } = plan;
      const move = (id: string, x: number, y: number) => {
        const one = box.current?.querySelector<HTMLElement>(`[data-thing="${id}"]`);
        if (one) one.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      };
      planets.forEach(({ id, x, y, orbit }, i) => {
        // The inner planets are faster, as they are in the sky.
        const turn = Math.sin(time.current * (0.55 - i * 0.045) + i * 1.7) * DRIFT * Math.min(1, 260 / orbit);
        const [dx, dy] = [x - sun.x, y - sun.y];
        const [toX, toY] = [dx * Math.cos(turn) - dy * Math.sin(turn) - dx, dx * Math.sin(turn) + dy * Math.cos(turn) - dy];
        move(id, toX, toY);
        if (id === 'earth' && moon) {
          const angle = -0.6 + time.current * 0.22;
          move('moon', toX + (Math.cos(angle) - Math.cos(-0.6)) * moon.orbit, toY + (Math.sin(angle) - Math.sin(-0.6)) * moon.orbit);
        }
      });
    },
  });

  const earth = plan.planets.find(({ id }) => id === 'earth')!;
  const moonSpot = plan.moon && { size: plan.moon.size, x: earth.x + Math.cos(-0.6) * plan.moon.orbit, y: earth.y + Math.sin(-0.6) * plan.moon.orbit };
  const draw = (id: SkyId, spot: Spot, className?: string) => (
    <Item key={id} as={spotted} id={id} spot={spot} className={cx('di-ball', className)} hasName={id !== 'moon'}>
      <Thing topic="planets" id={id} resource={env.resource} turns={!env.reducedMotion && !isBehind} />
    </Item>
  );
  return (
    <div ref={box} className="di-sky" data-panel={!dark || undefined}>
      <svg className="di-orbits" width={room.width} height={room.height} aria-hidden="true">
        {STARS.map(([x, y, r]) => (
          <circle key={`${x} ${y}`} cx={`${x}%`} cy={`${y}%`} r={r} fill="#fff" opacity={r > 1.6 ? 0.8 : 0.45} />
        ))}
        {plan.planets.map(({ id, orbit }) => (
          <circle key={id} cx={plan.sun.x} cy={plan.sun.y} r={orbit} />
        ))}
      </svg>
      {draw('sun', plan.sun, 'di-sun')}
      {plan.planets.map((planet) => draw(planet.id, planet))}
      {moonSpot && draw('moon', moonSpot, 'di-moon')}
    </div>
  );
}
const STARS = Array.from({ length: 46 }, (_, i) => [((i * 37.7) % 100).toFixed(1), ((i * 61.3 + (i % 7) * 9) % 100).toFixed(1), i % 6 === 0 ? 2 : 1.2] as const);

/* ---------- The map of the world ---------- */

export function WorldMap(props: PlaceProps) {
  const { things, room, env } = props;
  const plan = useMemo(() => atlas(things.map((id) => HOMES[id as InstrumentId]), room, env.scale), [things, room, env.scale]);
  const spotted = useSpots(props);
  const { map, homes, spots } = plan;
  return (
    <div className="di-map">
      <Lands x={map.x} y={map.y} width={map.width} height={map.height} room={room} />
      <svg className="di-threads" width={room.width} height={room.height} aria-hidden="true">
        {homes.map(([x, y], i) => (
          <g key={things[i]}>
            <path d={`M${x} ${y}L${spots[i].x} ${spots[i].y}`} />
            <circle cx={x} cy={y} r="5" />
          </g>
        ))}
      </svg>
      {things.map((id, i) => (
        <Item key={id} as={spotted} id={id} spot={spots[i]} className="di-pin">
          <span className="di-disc">
            <Thing topic="music" id={id} resource={env.resource} />
          </span>
        </Item>
      ))}
    </div>
  );
}

function Lands({ x, y, width, height, room }: { x: number; y: number; width: number; height: number; room: Size }) {
  return (
    <svg className="di-lands" width={room.width} height={room.height} aria-hidden="true">
      <g transform={`translate(${x} ${y}) scale(${width / MAP.width} ${height / MAP.height})`}>
        <path d={LANDS} transform="translate(3 8)" fill="#1B46B8" opacity="0.35" />
        <path d={LANDS} transform="translate(0 5)" fill="#2E9E5B" />
        <path d={LANDS} fill="#7ED37A" />
        <path d={LANDS} fill="none" stroke="#C9F2A9" strokeWidth="3" opacity="0.8" transform="translate(-1 -1)" />
      </g>
    </svg>
  );
}

/* ---------- The fence ---------- */

export function PaintedFence(props: PlaceProps) {
  const { things, room, env, visited } = props;
  const { cols, rows, plank } = useMemo(() => fence(things.length, room), [things.length, room]);
  const spotted = useSpots(props);
  const t = useT();
  return (
    <div className="di-fence" style={{ '--plank-w': `${plank.width}px`, '--plank-h': `${plank.height}px` } as CSSProperties}>
      {Array.from({ length: rows }, (_, row) => {
        const boards = things.slice(row * cols, (row + 1) * cols);
        const wide = plank.width >= 74;
        return (
          <div key={row} className="di-rail">
            <i />
            <i />
            {boards.map((id) => {
              const isPainted = visited.has(id) || env.reveal;
              return (
                <Item key={id} as={spotted} id={id} spot={{ x: 0, y: 0, size: plank.width }} hasName={false} className="di-plank" style={{ '--paint': COLOURS[id as ColourId] } as CSSProperties}>
                  <span className="di-wood" />
                  <span className="di-coat" data-on={isPainted || undefined} />
                  <span className="di-pot">
                    <Sign id={id as ColourId} />
                  </span>
                  {isPainted && wide && <FitText className="di-label">{t(wordOf('colours', id, env.resource))}</FitText>}
                </Item>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
