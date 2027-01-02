// The pictures of a story go on a film strip, and those of real life on a line of time.
import { useRef, useState, type CSSProperties } from 'react';
import { Drawing } from '@zero1/art';
import { cx } from '@zero1/ui';
import { DragArea, DragPiece, DropTarget, FitText, Tile, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Deal } from './deal.ts';
import { Film } from './Film.tsx';
import type { OrderConfig, OrderRound } from './logic.ts';
import { cardId, placeId } from './moves.ts';
import { intoRows, planRow } from './plan.ts';
import { Tray } from './Row.tsx';
import { sceneOf } from './scenes/index.ts';
import { S } from './strings.ts';
import { lineOf, useYears } from './tell.ts';
import { useRow } from './useRow.ts';

export type PictureRound = Extract<OrderRound, { mode: 'story' | 'history' }>;

/** Measured in heights of a card, as in order.css. */
const STRIP = { width: 1.3, gap: 0.1, extra: 0.3, head: 0 };
const TIME = { width: 1.3, gap: 0.16, extra: 0.4, head: 0 };

export function PictureStage({ round, deal, env, api }: StageProps<OrderConfig, PictureRound> & { deal: Deal }) {
  const { t, n, spoken } = useLocale();
  const { cards, tray } = deal;
  const isHistory = round.mode === 'history';
  const years = useYears(round.id);
  const table = useRef<HTMLDivElement>(null);
  const size = useStageSize(table);
  const [told, setTold] = useState<number | null>(null);
  const [isShown, setIsShown] = useState(false);

  const lines = cards.map(({ value }) => lineOf(round.id, value));
  const nameOf = (index: number) => t(lines[index]);
  const saying = useRef<Promise<unknown>>(null);
  const tell = (index: number) => {
    setTold(index);
    saying.current = api.say(lines[index]);
  };
  const ask = (before: number | undefined) => {
    if (isHistory) return before === undefined ? S.earliest : S.later;
    return before === undefined ? S.begins : spoken(S.goesOn, { name: spoken(lines[before]) });
  };

  // Sentences about real life want to be read, so they get room of their own.
  const letters = Math.round(Math.max(18, Math.min(26, size.height * 0.036)) * env.scale);
  const panel = isHistory ? Math.round(Math.min(letters * (size.width > 640 ? 3 : 4.2), size.height * 0.24)) : 0;
  const room = { width: size.width - 24, height: size.height - 24 };
  const plan = size.width > 0 ? planRow(room, { count: cards.length, ...(isHistory ? TIME : STRIP), max: 190 * env.scale, between: panel + (isHistory ? 20 : 12) }) : null;

  const row = useRow({ table, count: cards.length, given: round.given, nameOf, tellOf: (index) => lines[index], ask, sings: false, isReady: plan !== null, env, api });
  const { filled, next, isWhole } = row;
  useEnding(isWhole, isShown, env, api);

  const card = (index: number, isPlaced: boolean) => (
    <DragPiece id={cardId(index)} label={t(S.picture, { name: nameOf(index) })} disabled={isPlaced}>
      <Tile state={!isPlaced && row.glows(index) ? 'hint' : row.marks.of(cardId(index))} className="order-photo">
        <Drawing svg={sceneOf(round.id, cards[index].value)} draggable={false} />
        {isHistory && round.years === 'cards' && !isPlaced && <span className="order-year">{years[cards[index].value]}</span>}
      </Tile>
    </DragPiece>
  );

  const style = plan && ({ '--piece-w': `${plan.width}px`, '--piece-h': `${plan.height}px`, '--u': `${plan.height}px` } as CSSProperties);
  return (
    <DragArea
      env={env}
      api={isHistory ? api : { sfx: api.sfx, announce: () => {} }}
      onPick={isHistory ? (id) => tell(Number(id.split('-')[1])) : undefined}
      onDrop={row.drop}
      placeFor={isHistory ? undefined : row.placeFor}
      help={isHistory ? undefined : t(S.howTo)}
      className="order-stage"
    >
      <div ref={table} className={cx('order-table', isHistory ? 'order-time' : 'order-strip')} data-calm={env.reducedMotion || undefined}>
        {plan && style && (
          <>
            <ol role="list" aria-label={t(S.row)} className="order-rows" style={style}>
              {intoRows(row.places, plan.rows).map((places, line) => (
                <li key={line} className="order-line">
                  <ol role="list">
                    {places.map((place) => {
                      const isFilled = filled.includes(place);
                      const year = years[cards[place].value];
                      const isYearShown = isHistory && (isFilled || round.years === 'places');
                      return (
                        <li key={place} className="order-place" data-place-index={place} onClick={() => isFilled && !isWhole && !env.paused && tell(place)}>
                          <DropTarget id={placeId(place)} label={isYearShown ? t(S.placeOf, { n: n(place + 1), name: year }) : row.labelOf(place)} accepts={!isFilled} className="order-seat" data-next={(!isHistory && place === next && !env.reveal) || undefined} data-strong={(env.hint > 0 && place === next && !env.reveal) || undefined}>
                            {isFilled ? card(place, true) : <span className="order-number">{n(place + 1)}</span>}
                          </DropTarget>
                          {isHistory && (
                            <span className="order-date" data-open={!isYearShown || undefined}>
                              {isYearShown && <span>{year}</span>}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </li>
              ))}
            </ol>
            {isHistory && (
              <FitText className="order-panel" data-quiet={told === null || undefined} style={{ height: panel, fontSize: letters, maxWidth: Math.min(room.width, letters * 42) }}>
                {told === null ? t(S.listen) : nameOf(told)}
              </FitText>
            )}
            <Tray lines={intoRows(tray, plan.table)} isGone={(index) => filled.includes(index)} isDim={row.isDim} style={style}>
              {(index) => card(index, false)}
            </Tray>
          </>
        )}
      </div>
      {isWhole && !env.reveal && <Film round={round} cards={cards} env={env} api={api} saying={saying} onEnd={() => setIsShown(true)} />}
    </DragArea>
  );
}
