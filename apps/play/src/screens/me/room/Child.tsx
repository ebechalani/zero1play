import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { Icon } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { langOf, useLocale } from '@zero1/i18n';
import { Figure } from './Figure.tsx';
import type { Point } from './placing.ts';
import { hopFrom, perform } from './reactions.ts';
import { K } from './strings.ts';

export interface ChildProps {
  player: Profile;
  /** Where its feet are, in units of the room. */
  at: Point;
  depth: number;
  /** While somebody furnishes the room, it only watches. */
  still: boolean;
  onHello(): void;
  onWalk(dx: number, dy: number): void;
  onName(origin: Element): void;
}

const STEPS: Record<string, [number, number]> = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] };

/** The child in its room. It hops wherever somebody touches the floor. */
export function Child({ player, at, depth, still, onHello, onWalk, onName }: ChildProps) {
  const { t, dir } = useLocale();
  const { avatar, name } = player;
  const figure = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const was = useRef(at);

  useLayoutEffect(() => {
    const from = was.current;
    was.current = at;
    const unit = body.current!.offsetWidth / 200;
    hopFrom(figure.current!, (from.x - at.x) * unit, (from.y - at.y) * unit, 34 * unit);
  }, [at]);

  const press = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    onWalk(...step);
  };
  return (
    <div className="room-figure" ref={figure} data-still={still || undefined} style={{ '--x': at.x, '--y': at.y, zIndex: depth } as CSSProperties}>
      <button
        type="button"
        className="room-child"
        ref={body}
        disabled={still}
        aria-label={name ? t(K.hello, { name }) : t(K.helloGuest)}
        onKeyDown={press}
        onClick={() => {
          perform(body.current, 'hop');
          onHello();
        }}
      >
        <Figure avatar={avatar} />
      </button>
      {player.guest || !name ? (
        <button type="button" className="room-name room-name-wanted" dir={dir} disabled={still} onClick={(event) => onName(event.currentTarget)}>
          <Icon name="edit" />
          {t(K.nameMe)}
        </button>
      ) : (
        <span className="room-name" dir={dir} lang={langOf(name)}>
          {name}
        </span>
      )}
    </div>
  );
}
