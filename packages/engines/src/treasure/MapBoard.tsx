import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { CharacterView, usePress } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { CROSS, FOOT, PICTURES } from './drawings.ts';
import { Island } from './Island.tsx';
import { PAPER_EDGE, SIGN } from './layout.ts';
import { Loot } from './Loot.tsx';
import type { MapRound } from './plan.ts';
import { PLACES, S } from './strings.ts';
import type { useWords } from './useWords.ts';
import { same, squaresOf, type Square } from './ways.ts';

/** What one square shows beside its landmark. */
export interface SquareLook {
  /** `look`: the light bulb points here. `glimmer`: a gentle beginning. `retry`: not here. */
  call?: 'look' | 'glimmer' | 'retry';
  /** Direction of the feet that went over it, in degrees. */
  print?: number;
  isDot?: boolean;
  treasure?: { resource: Resource | undefined; isNew: boolean };
}

interface BoardProps {
  round: MapRound;
  unit: number;
  isWide: boolean;
  words: ReturnType<typeof useWords>;
  lookOf(square: Square): SquareLook;
  /** Lit up: whole columns and rows, or only their signs. */
  lit: { column?: number; row?: number; bands: boolean };
  /** Somebody walks over the map. */
  friend: { id: string; at: Square; hasFound: boolean } | null;
  focus: Square;
  onPress(square: Square, button: HTMLElement): void;
  children?: ReactNode;
}

const at = ({ x, y }: Square) => ({ '--x': x, '--y': y }) as CSSProperties;

export function MapBoard({ round, unit, isWide, words, lookOf, lit, friend, focus, onPress, children }: BoardProps) {
  const { t } = useLocale();
  const { cols, rows, guide, signs } = round;
  const hasSigns = guide === 'symbols' || guide === 'letters';
  const edge = hasSigns ? SIGN : 0;
  return (
    <div className="trs-map" dir="ltr" data-wide={isWide || undefined} style={{ '--u': `${unit}px` } as CSSProperties} role="group" aria-label={t(S.map)}>
      <span className="trs-roll" />
      <div className="trs-paper" onKeyDown={walkWithArrows} style={{ width: (cols + edge + 2 * PAPER_EDGE) * unit, height: (rows + edge + 2 * PAPER_EDGE) * unit }}>
        <div className="trs-field" style={{ left: (edge + PAPER_EDGE) * unit, top: PAPER_EDGE * unit, width: cols * unit, height: rows * unit }}>
          <Island round={round} />
          {squaresOf(round).map((square) => (
            <MapSquare key={`${square.x} ${square.y}`} square={square} round={round} words={words} look={lookOf(square)} isFocus={same(square, focus)} onPress={onPress} />
          ))}
          {lit.bands && lit.column !== undefined && <span className="trs-band" style={{ ...at({ x: lit.column, y: 0 }), width: unit, height: rows * unit }} />}
          {lit.bands && lit.row !== undefined && <span className="trs-band" style={{ ...at({ x: 0, y: lit.row }), width: cols * unit, height: unit }} />}
          {friend && (
            <span className="trs-friend" data-aside={friend.hasFound || undefined} style={at(friend.at)}>
              <CharacterView id={friend.id} expression={friend.hasFound ? 'celebrating' : 'idle'} />
            </span>
          )}
          {hasSigns && Array.from({ length: cols }, (_, x) => (
            <span key={`x${x}`} className="trs-edge" data-below data-lit={lit.column === x || undefined} style={at({ x, y: rows })}>
              <EdgeSign>{guide === 'symbols' ? <Drawing svg={PICTURES[signs.cols[x]]} /> : <b>{words.columnSign(x)}</b>}</EdgeSign>
            </span>
          ))}
          {hasSigns && Array.from({ length: rows }, (_, y) => (
            <span key={`y${y}`} className="trs-edge" data-lit={lit.row === y || undefined} style={at({ x: -1, y })}>
              <EdgeSign>{guide === 'symbols' ? <Drawing svg={PICTURES[signs.rows[y]]} /> : <b>{words.rowNumber(y)}</b>}</EdgeSign>
            </span>
          ))}
          {children}
        </div>
      </div>
      <span className="trs-roll" data-end />
    </div>
  );
}

/** The squares say their names themselves, so nobody has to hear these. */
const EdgeSign = ({ children }: { children: ReactNode }) => <span className="trs-sign" aria-hidden="true">{children}</span>;

interface SquareProps {
  square: Square;
  round: MapRound;
  words: BoardProps['words'];
  look: SquareLook;
  isFocus: boolean;
  onPress: BoardProps['onPress'];
}

function MapSquare({ square, round, words, look, isFocus, onPress }: SquareProps) {
  const { t, listOf } = useLocale();
  const press = usePress<HTMLButtonElement>((button) => onPress(square, button));
  const landmark = round.landmarks.find((landmark) => same(landmark.at, square));
  const { call, print, isDot, treasure } = look;
  const parts = [words.place(square), ...(landmark ? [t(PLACES[landmark.id])] : []), ...(treasure ? [t(treasure.resource?.name ?? S.coin)] : [])];
  return (
    <button
      type="button"
      className="trs-square"
      data-square={`${square.x} ${square.y}`}
      data-dark={(square.x + square.y) % 2 === 1 || undefined}
      data-call={call}
      data-landmark={landmark?.id}
      data-dug={treasure?.isNew || undefined}
      tabIndex={isFocus ? 0 : -1}
      aria-label={listOf(parts)}
      style={at(square)}
      {...press}
    >
      {landmark && <Drawing svg={PICTURES[landmark.id]} className="trs-landmark" />}
      {print !== undefined && (
        <svg className="trs-steps" viewBox="-30 -30 60 60" aria-hidden="true" style={{ rotate: `${print}deg` }}>
          <path d={FOOT} transform="translate(-9 5) scale(.52)" />
          <path d={FOOT} transform="translate(9 -7) scale(-.52 .52)" />
        </svg>
      )}
      {isDot && <i className="trs-dot" />}
      {treasure && (
        <span className="trs-dug" data-new={treasure.isNew || undefined}>
          <Drawing svg={CROSS} />
          <Loot resource={treasure.resource} />
        </span>
      )}
    </button>
  );
}
