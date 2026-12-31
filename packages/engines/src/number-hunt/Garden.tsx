import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { Caption, CharacterView } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { BUTTERFLY, CAN, HAND, SNAIL } from './drawings.ts';
import { spotOf, stoneAt } from './ground.ts';
import { Lawn } from './Lawn.tsx';
import type { Plot, Spot } from './layout.ts';
import type { GardenRound } from './plan.ts';
import { Shapes } from './shapes.tsx';
import { at, Label, StoneButton } from './StoneButton.tsx';
import { equationOf } from './stones.ts';
import { S } from './strings.ts';

export interface Remark {
  stone: number;
  isRight: boolean;
  text: string;
  /** The same words a second time are a new remark. */
  count: number;
}

interface GardenProps {
  round: GardenRound;
  plot: Plot;
  /** Names of the stones for screen readers. */
  names: readonly string[];
  /** Flowers in the order in which they opened. */
  flowers: readonly number[];
  tried: ReadonlyMap<number, number>;
  call: { stone: number; kind: 'glow' | 'invite' } | null;
  friend: { id: string; at: number; goal: number; pace: number; isWalking: boolean; face: Expression };
  snail: { at: number; time: number; looksRight: boolean } | null;
  /** The snail sleeps on the wood where nothing may move by itself. */
  hasRestingSnail: boolean;
  /** How often the can was tilted. */
  pours: number;
  remark: Remark | null;
  isBlooming: boolean;
  isCalm: boolean;
  onPress(stone: number): void;
  /** A finger or the mouse is pulled over the stones. */
  onLead(stone: number): void;
}

/** What is said about a stone takes the place of the plate in the friend’s hands. It never leaves the garden. */
const sideOf = (x: number, cols: number) => (x < (cols - 1) / 3 ? 'start' : x > ((cols - 1) * 2) / 3 ? 'end' : undefined);
const remarkAt = ({ x, y }: Spot, { cols, rows, width, height }: Plot): CSSProperties => {
  const side = sideOf(x, cols);
  const top = (y + (y < rows - 1 ? 0.5 : 0.42)) * height;
  return side ? { top, left: 0, width: cols * width } : { top, left: (x - cols) * width, width: (2 * cols + 1) * width };
};

/** The garden looks the same in every language. */
export function Garden({ round, plot, names, flowers, tried, call, friend, snail, hasRestingSnail, pours, remark, isBlooming, isCalm, onPress, onLead }: GardenProps) {
  const { t } = useLocale();
  const field = useRef<HTMLDivElement>(null);
  const pulled = useRef<{ stone: number | null } | null>(null);
  const { width, height, frame, edge, isTurned, cols, rows } = plot;
  const spot = (stone: number) => spotOf(round, isTurned, stone);

  const stoneBelow = ({ clientX, clientY }: PointerEvent) => {
    const box = field.current!.getBoundingClientRect();
    return stoneAt(round, isTurned, { x: Math.floor((clientX - box.left) / width), y: Math.floor((clientY - box.top) / height) });
  };
  const lead = (event: PointerEvent) => {
    if (!pulled.current || event.buttons === 0) return;
    const stone = stoneBelow(event);
    if (stone === null || stone === pulled.current.stone) return;
    pulled.current.stone = stone;
    onLead(stone);
  };

  const nameOf = (stone: number) => {
    const state = flowers.includes(stone) ? S.isFlower : tried.has(stone) ? S.isTried : snail?.at === stone ? S.hasSnail : null;
    return state ? t(state, { stone: names[stone] }) : names[stone];
  };
  const here = spot(friend.at);
  const style = {
    '--w': `${width}px`, '--h': `${height}px`, '--letters': `${plot.letters}px`, '--frame': `${frame}px`,
    '--s': `${Math.min(width, height)}px`,
    width: cols * width + 2 * (edge.side + frame), height: rows * height + edge.top + edge.bottom + 2 * frame,
  } as CSSProperties;
  const thing = (kind: string, stone: number, children: ReactNode) => <span className={`nh-thing ${kind}`} style={at(spot(stone))} aria-hidden="true">{children}</span>;

  return (
    <div className="nh-garden" dir="ltr" data-blooming={isBlooming || undefined} style={style} role="group" aria-label={t(S.garden)}>
      <Shapes wide={(width / height) * 100} />
      <Lawn plot={plot} seed={round.seed} />
      <div
        ref={field}
        className="nh-field"
        style={{ left: frame + edge.side, top: frame + edge.top, width: cols * width, height: rows * height }}
        onPointerDown={(event) => (pulled.current = { stone: stoneBelow(event) })}
        onPointerMove={lead}
        onPointerUp={() => (pulled.current = null)}
        onPointerCancel={() => (pulled.current = null)}
      >
        {round.stones.map((stone, id) => (
          <StoneButton
            key={id}
            id={id}
            stone={stone}
            {...spot(id)}
            flower={flowers.includes(id) ? flowers.indexOf(id) : null}
            isHeld={id === friend.at && !friend.isWalking}
            isTried={tried.has(id)}
            shakes={tried.get(id) ?? 0}
            call={call?.stone === id ? call.kind : undefined}
            isFocus={id === friend.goal}
            label={nameOf(id)}
            onPress={onPress}
          />
        ))}
        {friend.isWalking && thing('nh-aim', friend.goal, <i />)}
        <div className="nh-thing nh-friend" data-walking={friend.isWalking || undefined} style={at(here, { transitionDuration: `${friend.pace}ms` })}>
          <span className="nh-figure"><CharacterView id={friend.id} expression={friend.face} still={isCalm} /></span>
          {!friend.isWalking && remark?.stone !== friend.at && <span className="nh-plate" data-flower={flowers.includes(friend.at) || undefined}><Label equation={equationOf(round.stones[friend.at])} /></span>}
          {pours > 0 && (
            <span key={pours} className="nh-pour" aria-hidden="true">
              <Drawing svg={CAN} />
              <i /><i /><i />
            </span>
          )}
        </div>
        {snail && (
          <span className="nh-thing nh-snail" data-stone-of-snail={snail.at} data-right={snail.looksRight || undefined} style={at(spot(snail.at), { transitionDuration: `${snail.time}ms` })} aria-hidden="true">
            <Drawing svg={SNAIL} />
          </span>
        )}
        {call?.kind === 'invite' && thing('nh-hand', call.stone, <Drawing svg={HAND} />)}
        {remark && (
          <span key={remark.count} className="nh-remark" data-place={sideOf(spot(remark.stone).x, cols)} style={remarkAt(spot(remark.stone), plot)}>
            <Caption><bdi data-right={remark.isRight || undefined}>{remark.text}</bdi></Caption>
          </span>
        )}
      </div>
      {hasRestingSnail && <span className="nh-resting" aria-hidden="true"><Drawing svg={SNAIL} /></span>}
      {isBlooming && [0, 1, 2].map((i) => <span key={i} className="nh-butterfly" data-nth={i} aria-hidden="true"><Drawing svg={BUTTERFLY} /></span>)}
    </div>
  );
}
