import type { CSSProperties, PointerEvent } from 'react';
import { Drawing } from '@zero1/art';
import { Picture, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { CLIP, POST } from './drawings.ts';
import type { CraneRound } from './logic.ts';
import type { Box } from './room.ts';
import { S } from './strings.ts';
import { spotOf } from './world.ts';

interface PlanProps {
  round: CraneRound;
  env: StageEnv;
  box: Box;
  cell: number;
  /** The thing that shows itself, so that one finds it here. */
  twin: number | null;
  /** Where the things are in the yard. */
  places: readonly number[];
  onTap(thing: number): void;
}

/** The drawing on the wall: this is how the yard has to look. */
export function Plan({ round, env, box, cell, twin, places, onTap }: PlanProps) {
  const { t, n } = useLocale();
  const { cols, rows, posts, things, lines } = round;
  const at = (place: number) => {
    const { x, y } = spotOf(round, place);
    return { '--x': x, '--y': y } as CSSProperties;
  };
  const say = (name: string, place: number) => {
    const { x, y } = spotOf(round, place);
    return t(S.at, { name, x: n(x + 1), y: n(y + 1) });
  };
  const label = [...things.map(({ id, goal }) => say(t(env.resource(id)?.name), goal)), ...posts.map((place) => say(t(S.post), place))].join('; ');
  /** Touching a thing here calls the crane to it over there. Keys reach the things in the yard. */
  const tap = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLDivElement>) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const place = Math.floor(((clientX - left) / width) * cols) + cols * Math.floor(((clientY - top) / height) * rows);
    const thing = things.findIndex(({ goal }) => goal === place);
    if (thing >= 0) onTap(thing);
  };
  return (
    <div className="cr-plan" role="img" aria-label={t(S.plan, { things: label })} style={{ left: box.x, top: box.y, width: box.width, height: box.height, '--p': `${cell}px` } as CSSProperties}>
      <i className="cr-sheet" />
      <Drawing svg={CLIP} className="cr-clip" />
      <div className="cr-drawing" data-lines={lines || undefined} style={{ width: cols * cell, height: rows * cell }} onPointerUp={tap}>
        {posts.map((place) => (
          <span key={`post${place}`} className="cr-drawn cr-drawn-post" style={at(place)}>
            <Drawing svg={POST} />
          </span>
        ))}
        {things.map(({ id, goal }, i) => (
          <span key={id} className="cr-drawn" data-twin={i === twin || undefined} data-right={places[i] === goal || undefined} style={at(goal)}>
            <Picture resource={env.resource(id)} still alt="" />
          </span>
        ))}
      </div>
    </div>
  );
}
