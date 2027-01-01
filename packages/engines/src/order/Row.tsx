// Numbers on a train, and letters or words on a caterpillar.
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { cx } from '@zero1/ui';
import { DragArea, DragPiece, DropTarget, Tile, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Deal } from './deal.ts';
import type { OrderConfig, OrderRound } from './logic.ts';
import { useLetters, widthInLetters } from './measure.ts';
import { intoRows, planRow } from './plan.ts';
import { cardId, hop, placeId } from './moves.ts';
import { feet, head, locomotive, wheel } from './scenes/rides.ts';
import { S } from './strings.ts';
import { useRow } from './useRow.ts';

type RowRound = Extract<OrderRound, { mode: 'numbers' | 'letters' | 'words' }>;

/** Measured in heights of a card, as in order.css. */
const TRAIN = { gap: 0.3, extra: 0.52, head: 1.55 };
const CATERPILLAR = { gap: 0.2, extra: 0.62, head: 1.35 };
/** Letters on a card, as a share of its height, and how wide the card of a word is around them. */
const LETTERS = 0.4;
const AROUND = 0.62;

export function RowStage({ round, deal, env, api }: StageProps<OrderConfig, RowRound> & { deal: Deal }) {
  const { t, spoken } = useLocale();
  const { cards, tray } = deal;
  const table = useRef<HTMLDivElement>(null);
  const size = useStageSize(table);
  useLetters();
  const isTrain = round.mode === 'numbers';
  const isDown = round.mode === 'numbers' && round.down;
  const hasDots = round.mode === 'numbers' && env.difficulty === 1 && round.values.every((value) => Number.isInteger(value) && value > 0 && value <= 10);

  const longest = round.mode === 'letters' ? 0 : Math.max(...cards.map(({ text }) => widthInLetters(text)));
  // Long numbers and words need wider cards, but letters may also become a little smaller.
  const width = round.mode === 'words' ? Math.min(2.6, longest * LETTERS + AROUND) : Math.max(1, Math.min(1.45, longest * LETTERS + 0.3));
  const plan = size.width > 0 ? planRow({ width: size.width - 24, height: size.height - 28 }, { count: cards.length, width, ...(isTrain ? TRAIN : CATERPILLAR), max: 136 * env.scale, between: 12 }) : null;

  const nameOf = (index: number) => cards[index].spoken;
  const ask = (before: number | undefined) => {
    if (before !== undefined) return spoken(isTrain ? S.larger : S.after, { name: nameOf(before) });
    return isTrain ? (isDown ? S.largest : S.smallest) : S.alphabet;
  };
  const names = cards.map(({ spoken }) => spoken).join(', ');
  const saying = useRef<Promise<unknown>>(null);
  const row = useRow({
    table, count: cards.length, given: round.given, nameOf, tellOf: nameOf, ask, saying, down: isDown, sings: true, isReady: plan !== null, env, api,
    // Seven numbers with three digits would take longer than the solution stays.
    aloud: names.replace(/\D/g, '').length <= 12 ? names : undefined,
  });
  const { filled, next, isWhole } = row;
  useEnding(isWhole, row.isSung, env, api);

  /** Whoever leads the row likes to be touched, too. */
  const greet = (leader: Element) => {
    if (env.paused || env.reveal || isWhole) return;
    hop(leader, env);
    [67, 72].forEach((pitch) => api.note(pitch, { instrument: isTrain ? 'trumpet' : 'flute', seconds: 0.25, volume: 0.5 }));
  };

  const card = (index: number, isPlaced: boolean) => (
    <DragPiece id={cardId(index)} label={cards[index].spoken} disabled={isPlaced}>
      <Tile state={!isPlaced && row.glows(index) ? 'hint' : row.marks.of(cardId(index))} className="order-card">
        <Face text={t(cards[index].text)} dots={hasDots ? cards[index].value : 0} isWord={round.mode === 'words'} isTelling={env.hint > 0} />
      </Tile>
    </DragPiece>
  );

  const style = plan && ({ '--piece-w': `${plan.width}px`, '--piece-h': `${plan.height}px`, '--u': `${plan.height}px` } as CSSProperties);
  return (
    <DragArea
      env={env}
      api={{ sfx: api.sfx, announce: () => {} }}
      onPick={(id) => {
        saying.current = api.say(nameOf(Number(id.split('-')[1])));
      }}
      onDrop={row.drop}
      placeFor={row.placeFor}
      help={t(S.howTo)}
      className="order-stage"
    >
      <div ref={table} className={cx('order-table', isTrain ? 'order-train' : 'order-caterpillar')} data-whole={filled.length === cards.length || undefined} data-held={env.held || undefined} data-calm={env.reducedMotion || undefined}>
        {plan && style && (
          <>
            <ol role="list" aria-label={t(S.row)} className="order-rows" style={style}>
              {intoRows(row.places, plan.rows).map((places, line) => (
                <li key={line} className="order-line">
                  {line === 0 && <Head isTrain={isTrain} isDown={isDown} isJoined={filled.includes(0)} onTouch={greet} />}
                  <ol role="list">
                    {places.map((place, at) => (
                      <li key={place} className="order-place" data-place-index={place} onClick={() => row.touch(place)} data-shade={isTrain ? place % 5 : place % 2} data-joined={(filled.includes(place) && filled.includes(place + 1) && at < places.length - 1) || undefined} style={{ '--ring': ringSize(place, cards.length, isDown) } as CSSProperties}>
                        <Carrier isTrain={isTrain} />
                        <DropTarget id={placeId(place)} label={row.labelOf(place)} accepts={!filled.includes(place)} className="order-seat" data-next={(place === next && !env.reveal) || undefined} data-strong={(env.hint > 0 && place === next) || undefined}>
                          {filled.includes(place) ? card(place, true) : <span className="order-ring" />}
                        </DropTarget>
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
            <Tray lines={intoRows(tray, plan.table)} isGone={(index) => filled.includes(index)} isDim={row.isDim} style={style}>
              {(index) => card(index, false)}
            </Tray>
          </>
        )}
      </div>
    </DragArea>
  );
}

/** Rings of growing size show from the first moment what the order is. */
const ringSize = (place: number, count: number, isDown: boolean) => 0.24 + (0.5 * (isDown ? count - 1 - place : place)) / (count - 1);

/** The cards that are left. Everyone keeps its place, so nothing moves away under a finger. */
export function Tray({ lines, isGone, isDim, style, children }: { lines: number[][]; isGone(index: number): boolean; isDim(index: number): boolean; style: CSSProperties; children(index: number): ReactNode }) {
  const { t } = useLocale();
  return (
    <div role="group" aria-label={t(S.cards)} className="order-tray" style={style}>
      {lines.map((line, i) => (
        <div key={i}>
          {line.map((index) => (
            <div key={index} className="order-spot" data-card data-dim={isDim(index) || undefined}>
              {!isGone(index) && children(index)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Face({ text, dots, isWord, isTelling }: { text: string; dots: number; isWord: boolean; isTelling: boolean }) {
  // Whoever asks for help sees that only the first letter counts. Arabic letters are joined, so there the word stays whole.
  const first = /^\p{Script=Latin}\p{M}*/u.exec(text)?.[0];
  return (
    <span className="order-face" data-dots={dots > 0 || undefined} data-length={isWord ? undefined : Math.min(6, text.length)} dir={isWord ? undefined : 'ltr'}>
      {isWord && isTelling && first ? (
        <span>
          <b>{first}</b>
          {text.slice(first.length)}
        </span>
      ) : (
        <span>{text}</span>
      )}
      {dots > 0 && (
        <span className="order-dots" aria-hidden>
          {Array.from({ length: dots }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
    </span>
  );
}

function Head({ isTrain, isDown, isJoined, onTouch }: { isTrain: boolean; isDown: boolean; isJoined: boolean; onTouch(leader: Element): void }) {
  if (!isTrain)
    return (
      <span className="order-head" aria-hidden onClick={(event) => onTouch(event.currentTarget)}>
        <Drawing svg={head()} draggable={false} />
      </span>
    );
  return (
    <span className="order-loco" data-joined={isJoined || undefined} aria-hidden onClick={(event) => onTouch(event.currentTarget)}>
      <i className="order-smoke" />
      <i className="order-smoke" />
      <i className="order-smoke" />
      <Drawing svg={locomotive()} draggable={false} />
      {[0, 1, 2].map((i) => (
        <Drawing key={i} svg={wheel()} className="order-wheel" draggable={false} />
      ))}
      <span className="order-sign" data-down={isDown || undefined}>
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

/** What is below a card: a wagon with wheels, or a round piece of caterpillar with feet. */
function Carrier({ isTrain }: { isTrain: boolean }) {
  if (!isTrain)
    return (
      <span className="order-body" aria-hidden>
        <Drawing svg={feet()} draggable={false} />
      </span>
    );
  return (
    <span className="order-wagon" aria-hidden>
      <Drawing svg={wheel()} className="order-wheel" draggable={false} />
      <Drawing svg={wheel()} className="order-wheel" draggable={false} />
    </span>
  );
}
