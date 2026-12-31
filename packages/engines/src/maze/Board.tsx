import type { ComponentProps, CSSProperties, RefObject } from 'react';
import { Drawing } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { CharacterView, Picture, type StageEnv } from '@zero1/engine-sdk';
import { carPicture, GOAL_PICTURES, HAND, itemPicture } from './drawings.ts';
import { Ground } from './Ground.tsx';
import { RIM, type StagePlan } from './layout.ts';
import type { MazeRound } from './logic.ts';
import { beside, exits, HEADINGS, headingTo, STEP_X, STEP_Y, type Heading, type Maze } from './maze.ts';
import { inSight } from './steer.ts';

/** A piece of the way that was walked. */
export interface Mark {
  from: number;
  heading: Heading;
  /** Somebody came back here. */
  isTwice: boolean;
}
/** What moves without React: the clock of the game writes its place. */
export interface Movers {
  friend: RefObject<HTMLDivElement | null>;
  body: RefObject<HTMLDivElement | null>;
  car: RefObject<HTMLDivElement | null>;
  light: RefObject<HTMLElement | null>;
  goal: RefObject<HTMLDivElement | null>;
}

interface BoardProps extends Omit<ComponentProps<'div'>, 'ref'> {
  round: MazeRound;
  env: StageEnv;
  maze: Maze;
  plan: StagePlan;
  movers: Movers;
  board: RefObject<HTMLDivElement | null>;
  place: number;
  heading: Heading;
  face: Expression;
  marks: readonly Mark[];
  taken: ReadonlySet<number>;
  /** Dots on the next stretch of the way. */
  dots: readonly number[];
  /** Nobody has touched anything yet, or somebody touched a place that is too far away: show what can be done. */
  inviting: 'hand' | 'places' | null;
  isLit: boolean;
  isWon: boolean;
}

/** How far the friend sees at night, in places. */
const LIGHT = { 1: 2.3, 2: 1.9, 3: 1.6 } as const;

const at = (spot: { x: number; y: number }, more?: Record<string, string | number>) => ({ '--x': spot.x, '--y': spot.y, ...more }) as CSSProperties;

/** The maze from above. It looks the same in every language. */
export function Board({ round, env, maze, plan, movers, board, place, heading, face, marks, taken, dots, inviting, isLit, isWon, ...rest }: BoardProps) {
  const { view, place: size, board: box } = plan;
  const { mode, look } = round;
  const isDark = mode === 'dark';
  const isOpen = taken.size === maze.items.length;
  const shown = view.heading(heading);
  const isWall = !exits(maze, place).includes(heading);
  const sights = inviting ? inSight(maze, place, isOpen).slice(0, inviting === 'hand' ? 1 : undefined) : [];
  const picture = (id: string | null, own: string) => (id ? <Picture resource={env.resource(id)} alt="" className="mz-picture" /> : <Drawing svg={own} className="mz-picture" />);
  return (
    <div
      ref={board}
      className="mz-board"
      dir="ltr"
      data-look={look}
      data-dark={isDark || undefined}
      data-won={isWon || undefined}
      style={{ insetInlineStart: box.x, top: box.y, width: box.width, height: box.height, '--c': `${size}px`, '--rim-side': `${RIM.side * size}px`, '--rim-top': `${RIM.top * size}px`, '--rim-bottom': `${RIM.bottom * size}px` } as CSSProperties}
      {...rest}
    >
      <Ground maze={maze} view={view} look={look} />
      <div className="mz-land">
        <i className="mz-thing mz-mat" style={at(view.at(maze.start))} />
        <i className="mz-thing mz-pad" style={at(view.at(maze.goal))} />
      </div>
      {isDark && (
        <div className="mz-dusk" data-lit={isLit || undefined}>
          <div className="mz-night">
            <i ref={movers.light} style={{ '--far': `${2.1 * Math.max(box.width, box.height)}px`, '--light': `${LIGHT[env.difficulty] * size}px` } as CSSProperties} />
          </div>
        </div>
      )}
      <div className="mz-land">
        {marks.map(({ from, heading, isTwice }, i) => (
          <i key={i} className="mz-mark" data-twice={isTwice || undefined} style={at(view.at(from), { rotate: `${(view.heading(heading) - 1) * 90}deg` })} />
        ))}
        {/* A line between the dots, because at night nobody sees the walls between them. */}
        {dots.map((dot, i) => {
          const from = dots[i - 1] ?? place;
          return HEADINGS.some((heading) => beside(maze, from, heading) === dot) && <i key={`to${dot}`} className="mz-mark" data-guide style={at(view.at(from), { rotate: `${(view.heading(headingTo(maze, from, dot)) - 1) * 90}deg` })} />;
        })}
        {dots.map((dot, i) => (
          <i key={dot} className="mz-thing mz-dot" style={at(view.at(dot), { animationDelay: `calc(${i % 8} * 130ms / var(--z1-speed, 1))` })} />
        ))}
        {sights.map((sight, i) => (
          <i key={`sight${sight}`} className="mz-thing mz-sight" style={at(view.at(sight), { animationDelay: `calc(${i} * 140ms / var(--z1-speed, 1))` })} />
        ))}
        {maze.items.length > 0 && <Gate maze={maze} plan={plan} count={taken.size} isOpen={isOpen} />}
        {maze.items.map((item, i) => (
          <div key={i} className="mz-thing mz-item" data-item={i} data-taken={taken.has(i) || undefined} data-own={round.itemId === null || undefined} style={at(view.at(item), { animationDelay: `${i * -0.7}s` })}>
            {picture(round.itemId, itemPicture(look, isDark))}
          </div>
        ))}
        <div ref={movers.goal} className="mz-thing mz-goal" style={at(view.at(maze.goal))}>
          {picture(round.goalId, GOAL_PICTURES[round.goal])}
        </div>
        <div ref={movers.friend} className="mz-friend" data-drives={mode === 'turns' || undefined}>
          {mode === 'turns' && (
            <div ref={movers.car} className="mz-car">
              <i className="mz-beam" data-short={isWall || undefined} />
              <Drawing svg={carPicture(env.difficulty < 3)} className="mz-car-body" />
              {env.difficulty === 1 && !isWon && <i className="mz-arrow" data-short={isWall || undefined} />}
            </div>
          )}
          <div ref={movers.body} className="mz-body">
            <CharacterView id={round.walkerId ?? env.friend} expression={face} look={[STEP_X[shown], STEP_Y[shown]]} still={env.reducedMotion} className="mz-figure" />
          </div>
        </div>
        {inviting === 'hand' && sights.length > 0 && <Hand from={view.at(place)} to={view.at(sights[0])} />}
      </div>
    </div>
  );
}

/** A hand shows what one can do: take the friend along. */
function Hand({ from, to }: { from: { x: number; y: number }; to: { x: number; y: number } }) {
  return (
    <div className="mz-thing mz-hand" style={at(from)}>
      <div style={{ '--dx': to.x - from.x, '--dy': to.y - from.y } as CSSProperties}>
        <Drawing svg={HAND} />
      </div>
    </div>
  );
}

/** Stands in front of the goal while something is missing. It has a lamp for everything that is to be collected. */
function Gate({ maze, plan: { view }, count, isOpen }: { maze: Maze; plan: StagePlan; count: number; isOpen: boolean }) {
  const door = view.heading(exits(maze, maze.goal)[0]);
  return (
    <div className="mz-thing mz-gate" data-open={isOpen || undefined} style={at(view.at(maze.goal))}>
      <div style={{ rotate: `${door * 90}deg` }}>
        <i />
        <i />
        <span>
          {maze.items.map((_, i) => (
            // The lamps go on from left to right, however the gate is turned.
            <b key={i} data-on={(door === 2 || door === 3 ? maze.items.length - 1 - i : i) < count || undefined} />
          ))}
        </span>
      </div>
    </div>
  );
}
