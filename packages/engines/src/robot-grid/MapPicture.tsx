import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { CharacterView, Picture } from '@zero1/engine-sdk';
import { FLAG, ROCK, STAR, wallAt } from './drawings.ts';
import type { RobotConfig } from './logic.ts';
import { DIRECTIONS, type Cell, type RobotMap } from './world.ts';

interface MapPictureProps {
  map: RobotMap;
  /** Who walks, where to, and what is in the way. */
  look: Pick<RobotConfig, 'robotId' | 'goalId' | 'itemId' | 'wallIds'>;
  resource(id: string): Resource | undefined;
  /** The robot has a front, and it matters. */
  turns: boolean;
  /** Any CSS length: the side of a tile. */
  tile: string;
  className?: string;
  /** Finding the goal is the task, so it is not shown. */
  isSecret?: boolean;
  /** Goes on top of everything, in the units of the map. */
  children?: ReactNode;
}

const at = ({ x, y }: Cell) => ({ '--x': x, '--y': y }) as CSSProperties;

/** A flat little map, for paper and for the editor. The world is never mirrored. */
export function MapPicture({ map, look, resource, turns, tile, className, isSecret, children }: MapPictureProps) {
  const picture = (id: string | null, fallback: string) => (id ? <Picture resource={resource(id)} still alt="" /> : <Drawing svg={fallback} />);
  const { cols, rows, start, goal, walls, items } = map;
  return (
    <div className={`rg-map ${className ?? ''}`} style={{ '--c': tile, '--cols': cols, '--rows': rows } as CSSProperties}>
      {Array.from({ length: cols * rows }, (_, i) => (
        <i key={i} data-dark={((i % cols) + Math.floor(i / cols)) % 2 === 1 || undefined} style={at({ x: i % cols, y: Math.floor(i / cols) })} />
      ))}
      {walls.map((wall) => (
        <span key={`${wall.x},${wall.y}`} data-kind="wall" style={at(wall)}>
          {picture(wallAt(look.wallIds, wall), ROCK)}
        </span>
      ))}
      {items.map((item, i) => (
        <span key={`item${i}`} data-kind="item" style={at(item)}>
          {picture(look.itemId, STAR)}
        </span>
      ))}
      {!isSecret && (
        <span data-kind="goal" style={at(goal)}>
          {look.goalId && <Drawing svg={FLAG} className="rg-flag" />}
          {picture(look.goalId, FLAG)}
        </span>
      )}
      <span data-kind="robot" style={at(start)}>
        {turns && <b style={{ rotate: `${DIRECTIONS.indexOf(start.dir) * 90}deg` }} />}
        <CharacterView id={look.robotId ?? 'one'} still className="rg-map-robot" />
      </span>
      {children}
    </div>
  );
}
