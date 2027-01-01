import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { DragArea, DragPiece, DropTarget, PieceGap, PieceGrid, Tile, useKeys, useStageSize, type Drop, type Paint, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { nameOfSign } from '../typing/names.ts';
import { Board, emsOf, PictureButton, tallOf } from './Board.tsx';
import type { BuildRound, LettersConfig, MissingRound } from './logic.ts';
import { fly } from './moves.ts';
import { planBoard } from './room.ts';
import { partsOf } from './shape.ts';
import { S } from './strings.ts';
import { useFill } from './useFill.ts';
import { useMeasure } from './useMeasure.ts';
import { lettersOf } from './words.ts';

const PAINTS: Paint[] = ['yellow', 'coral', 'turquoise', 'purple', 'orange', 'pink', 'blue'];
/** Milliseconds. A second tap this soon on a letter that was right is an accident. */
const ECHO = 500;
const placeId = (at: number) => `place-${at}`;

/** A picture, its word with empty places, and letters to put into them: the missing one among others, or all of them mixed up. */
export function Tiles({ round, env, api }: StageProps<LettersConfig, MissingRound | BuildRound>) {
  const { t, n, lang, dir } = useLocale();
  const isBuild = round.mode === 'build';
  const letters = useMemo(() => lettersOf(t(round.word)), [round.word, t]);
  const gaps = useMemo(() => (round.mode === 'build' ? letters.map((_, i) => i) : round.gaps), [round, letters]);
  const tray = (round.mode === 'build' ? round.tray : round.choices) ?? [];
  const fill = useFill({ env, api, resourceId: round.resourceId, letters, gaps, isWord: isBuild, slips: isBuild ? 1 : 0, isAnyOrder: !isBuild });
  const { filled, next, isPaused, isWhole } = fill;

  /** Letters to build with are there once each. Missing ones could be needed twice. */
  const [used, setUsed] = useState<readonly number[]>([]);
  const lastRight = useRef({ sign: '', at: -Infinity });
  const table = useRef<HTMLDivElement>(null);
  /** Where the letter comes from that has just found its place. */
  const flight = useRef<{ at: number; from: DOMRect } | null>(null);

  const put = (at: number, tile: number) => {
    const from = table.current?.querySelector(`[data-piece="tile-${tile}"]`)?.getBoundingClientRect();
    flight.current = from ? { at, from } : null;
    lastRight.current = { sign: tray[tile], at: performance.now() };
    if (isBuild) setUsed((before) => [...before, tile]);
    fill.accept(at);
  };
  useLayoutEffect(() => {
    if (flight.current) fly(flight.current.from, table.current?.querySelector(`[data-at="${flight.current.at}"] [data-sign]`), env);
    flight.current = null;
  }, [filled, env]);

  const signOf = (pieceId: string) => tray[Number(pieceId.slice(5))];
  /** One tap is enough. A letter that fits nowhere tries the place that waits. */
  const placeFor = (pieceId: string) => {
    const sign = signOf(pieceId);
    const at = fill.placeOf(sign, true);
    if (at === undefined && sign === lastRight.current.sign && performance.now() - lastRight.current.at < ECHO) return null;
    return at === undefined && next === undefined ? null : placeId(at ?? next!);
  };
  const drop = ({ pieceId, targetId }: Drop) => {
    const [tile, at] = [Number(pieceId.slice(5)), Number(targetId.slice(6))];
    if (letters[at].sign.toLowerCase() !== tray[tile]) {
      fill.refuse(tray[tile]);
      return false;
    }
    put(at, tile);
  };
  const write = (sign: string): void | false => {
    const at = fill.placeOf(sign, false);
    const tile = at === undefined ? -1 : tray.findIndex((letter, i) => !used.includes(i) && letter === letters[at].sign.toLowerCase());
    if (at === undefined || tile < 0) {
      fill.refuse(sign);
      return false;
    }
    put(at, tile);
  };
  useKeys({ lang, paused: isPaused, signs: 'letters', onSign: (sign) => write([...sign][0]) });

  /* The first hint leaves two letters, the second one shows the right one and where it goes. */
  const wanted = next === undefined || isPaused ? -1 : tray.findIndex((letter, i) => !used.includes(i) && letter === letters[next].sign.toLowerCase());
  const other = tray.findIndex((letter, i) => !used.includes(i) && letter !== tray[wanted]);
  const stateOf = (tile: number): PieceState => {
    if (wanted < 0 || env.hint === 0) return 'idle';
    if (tile === wanted) return env.hint > 1 ? 'hint' : 'idle';
    return tile === other ? 'idle' : 'disabled';
  };

  const size = useStageSize(table);
  const measure = useMeasure();
  const ems = emsOf(partsOf(letters, gaps), lang, measure);
  const plan = planBoard(size, { ems, tiles: tray.length, tall: tallOf(lang), scale: env.scale });
  const target = (at: number, well: ReactNode) => (
    <DropTarget id={placeId(at)} label={t(S.gap, { n: n(at + 1) })} accepts={!filled.has(at)} className="le-target">
      {well}
    </DropTarget>
  );

  return (
    // What a `DragArea` announces is meant for two steps. This game needs one.
    <DragArea env={{ ...env, paused: isPaused }} api={{ sfx: api.sfx, announce: () => {} }} onDrop={drop} placeFor={placeFor} help={t(S.howTo)}>
      <div ref={table} className="le-table" data-beside={plan.isBeside || undefined} style={{ gap: plan.gap }}>
        {size.width > 0 && (
          <>
            <PictureButton resource={fill.resource} size={plan.picture} isHappy={fill.isDone} onPress={() => void fill.speak()} />
            <div className="le-desk" style={{ gap: plan.gap }}>
              <Board
                letters={letters} wells={gaps} filled={filled} next={isPaused ? undefined : next} shake={fill.shake} lang={lang} size={plan.letter} isWhole={isWhole} label={t(S.word)} wrap={target}
                faint={(at) => (round.mode === 'build' && round.isOutlined) || (env.hint > 1 && at === next)}
              />
              {plan.tiles && (
                <div className="le-tray" data-done={isWhole || undefined} role="group" aria-label={t(S.letters)} dir={dir}>
                  <PieceGrid grid={plan.tiles}>
                    {tray.map((letter, tile) =>
                      used.includes(tile) ? (
                        <PieceGap key={tile} />
                      ) : (
                        <DragPiece key={tile} id={`tile-${tile}`} label={nameOfSign(letter, lang)} disabled={stateOf(tile) === 'disabled'} copy={!isBuild}>
                          <LetterTile letter={letter} paint={PAINTS[tile % PAINTS.length]} state={stateOf(tile)} />
                        </DragPiece>
                      ),
                    )}
                  </PieceGrid>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DragArea>
  );
}

const LetterTile = ({ letter, paint, state }: { letter: string; paint: Paint; state: PieceState }) => (
  <Tile paint={paint} state={state} className="le-tile">
    <b style={{ '--sign': letter.length } as CSSProperties}>{letter}</b>
  </Tile>
);
