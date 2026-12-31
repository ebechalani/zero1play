import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Drawing } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { CharacterView, Picture, type StageEnv } from '@zero1/engine-sdk';
import { FLAG, GIFT, ROCK, STAR, wallAt } from './drawings.ts';
import { RIM, type Box } from './layout.ts';
import type { RobotRound } from './logic.ts';
import { DIRECTIONS, same, type Cell, type Direction, type Step } from './world.ts';

/** Where the robot is and which way it looks. The angle never jumps back, so it always turns the short way. */
export interface Pose extends Cell {
  dir: Direction;
  angle: number;
}

interface BoardProps {
  round: RobotRound;
  env: StageEnv;
  room: Box;
  cell: number;
  /** For screen readers: the whole map in words. */
  label: string;
  pose: Pose;
  face: Expression;
  /** Milliseconds for one step. */
  pace: number;
  /** Counts the steps. When the last one was a bump, the robot leans against what is in the way. */
  bump: { key: number; dir: Direction } | null;
  taken: ReadonlySet<number>;
  /** Counts how often the robot shook its head. */
  shake?: number;
  /** The things to pick up ask for attention. */
  calling: boolean;
  /** Where the robot has been: it leaves prints on these tiles. */
  trail: readonly Cell[];
  /** The last step of a walk that did not arrive. The place stays marked, so that one can see what to change. */
  stopped: Pick<Step, 'x' | 'y' | 'dir' | 'bump'> | undefined;
  /** Dots on the next tiles. */
  way: readonly Cell[];
  /** The robot has arrived, and its whole world is happy. */
  won: boolean;
  goal: RefObject<HTMLDivElement | null>;
  /** Nobody knows the goal yet: something is hidden there. Later it comes out, and then the robot holds it up. */
  prize?: 'hidden' | 'found' | 'held';
  /** Something to touch, above everything. It is as big as all the tiles together. */
  children?: ReactNode;
}

const TOWARDS: Record<Direction, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const at = ({ x, y }: Cell, more?: CSSProperties) => ({ '--x': x, '--y': y, ...more }) as CSSProperties;
/** Whatever stands further down is in front. */
const layer = (y: number, over = 0) => y * 4 + 2 + over;

/** A floating toy world, seen from above. It looks the same in every language: right stays right. */
export function Board({ round, env, room, cell, label, pose, face, pace, bump, shake = 0, taken, calling, trail, stopped, way, won, goal, prize, children }: BoardProps) {
  const { map, control } = round;
  const [width, height] = [(map.cols + RIM.side * 2) * cell, (map.rows + RIM.top + RIM.bottom) * cell];
  const body = useRef<HTMLDivElement>(null);
  const picture = (id: string | null, fallback: string, className: string) =>
    id ? <Picture resource={env.resource(id)} alt="" className={className} /> : <Drawing svg={fallback} className={className} />;
  /** Everything comes down around the goal when the round begins, and a wave runs from there when it is solved. A hidden goal must not be given away. */
  const centre = prize === 'hidden' ? map.start : map.goal;
  const far = ({ x, y }: Cell) => ({ '--far': Math.hypot(x - centre.x, y - centre.y).toFixed(1) }) as CSSProperties;

  useEffect(() => {
    if (!bump || env.reducedMotion) return;
    const [x, y] = TOWARDS[bump.dir];
    const away = `translate(${x * 26}%, ${y * 26}%)`;
    const animation = body.current!.animate(
      [{ transform: 'none' }, { transform: away, offset: 0.35, easing: 'ease-out' }, { transform: `translate(${x * -6}%, ${y * -6}%)`, offset: 0.65 }, { transform: 'none' }],
      { duration: pace * 1.4, easing: 'ease-in' },
    );
    return () => animation.cancel();
  }, [bump, pace, env.reducedMotion]);

  useEffect(() => {
    if (shake === 0 || env.reducedMotion) return;
    const lean = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });
    const animation = body.current!.animate([lean(0), lean(-13), lean(11), lean(-7), lean(0)], { duration: 460 / env.speed, easing: 'ease-in-out' });
    return () => animation.cancel();
  }, [shake, env.reducedMotion, env.speed]);

  const tiles = Array.from({ length: map.rows * map.cols }, (_, i): Cell => ({ x: i % map.cols, y: Math.floor(i / map.cols) }));
  const walls = map.walls.map((wall) => ({ ...wall, picture: wallAt(round.wallIds, wall) }));
  const [dx, dy] = TOWARDS[pose.dir];
  const ahead: Cell = { x: pose.x + dx, y: pose.y + dy };
  return (
    <div
      className="rg-board"
      role={children ? 'group' : 'img'}
      aria-label={label}
      data-won={won || undefined}
      style={
        {
          insetInlineStart: room.x + (room.width - width) / 2,
          top: room.y + (room.height - height) / 2,
          width,
          height,
          '--c': `${cell}px`,
          '--step': `${pace}ms`,
        } as CSSProperties
      }
    >
      <div className="rg-island" />
      <div className="rg-land" style={{ left: RIM.side * cell, top: RIM.top * cell }}>
        {tiles.map((tile) => (
          <i key={`${tile.x},${tile.y}`} className="rg-tile" data-dark={(tile.x + tile.y) % 2 === 1 || undefined} data-goal={(prize !== 'hidden' && same(tile, map.goal)) || undefined} style={at(tile, far(tile))} />
        ))}
        {trail
          .filter((tile, i) => trail.findIndex((other) => same(other, tile)) === i)
          .map((tile) => (
            <i key={`trail${tile.x},${tile.y}`} className="rg-print" style={at(tile)} />
          ))}
        {stopped && (
          <i className="rg-stopped" data-bump={stopped.bump || undefined} style={at(stopped)}>
            {(stopped.bump || control === 'turns') && <b style={{ rotate: `${DIRECTIONS.indexOf(stopped.dir) * 90}deg` }} />}
          </i>
        )}
        {way.map((tile, i) => (
          <i key={`way${tile.x},${tile.y}`} className="rg-dot" data-around={map.items.some((item, i) => same(item, tile) && !taken.has(i)) || undefined} style={at(tile, { animationDelay: `calc(${i} * 160ms / var(--z1-speed, 1))` })} />
        ))}
        {control === 'turns' && (
          <div className="rg-turntable" style={at(pose)}>
            <div style={{ transform: `rotate(${pose.angle}deg)` }}>
              <i className="rg-beam" data-out={!tiles.some((tile) => same(tile, ahead)) || undefined} />
              <i className="rg-disc" />
            </div>
          </div>
        )}
        {walls.map((wall) => (
          <div key={`${wall.x},${wall.y}`} className="rg-thing rg-wall" data-block={wall.picture ? '' : undefined} style={at(wall, { zIndex: layer(wall.y), ...far(wall) })}>
            {picture(wall.picture, ROCK, 'rg-picture')}
          </div>
        ))}
        {map.items.map((item, i) => (
          <div key={`item${i}`} className="rg-thing rg-item" data-taken={taken.has(i) || undefined} data-calling={calling || undefined} style={at(item, { zIndex: layer(item.y), ...far(item) })}>
            {picture(round.itemId, STAR, 'rg-picture')}
          </div>
        ))}
        {prize ? (
          <div ref={goal} className="rg-thing rg-prize" data-prize={prize} style={at(map.goal, { zIndex: layer(map.goal.y, prize === 'held' ? 2 : 0) })}>
            {prize !== 'hidden' && picture(round.goalId, GIFT, 'rg-picture')}
          </div>
        ) : (
          <div ref={goal} className="rg-thing rg-goal" style={at(map.goal, { zIndex: layer(map.goal.y), ...far(map.goal) })}>
            {/* The goal and the things to pick up may both be stars. Only the goal has a flag. */}
            {round.goalId && <Drawing svg={FLAG} className="rg-flag" />}
            {picture(round.goalId, FLAG, 'rg-picture')}
          </div>
        )}
        <div className="rg-thing rg-robot" style={at(pose, { zIndex: layer(pose.y, 1) })}>
          <div ref={body} className="rg-robot-body">
            <CharacterView id={round.robotId ?? env.friend} expression={face} look={TOWARDS[pose.dir]} still={env.reducedMotion} className="rg-robot-figure" />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
