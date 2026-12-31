// Words become a sentence. They have no places of their own: each one joins the end of the line, as in writing.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, heard, useEnding, useMarks, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { mayFollow, nextOf, type Deal } from './deal.ts';
import type { OrderConfig, OrderRound } from './logic.ts';
import { useLetters, widthInLetters } from './measure.ts';
import { enter, fly, hop } from './moves.ts';
import { planWords } from './plan.ts';
import { S } from './strings.ts';
import { cardId } from './useRow.ts';

const LINE = 'line';
/** Pixels: the smallest and the biggest letters. */
const LETTERS = { min: 17, max: 46 };
const EDGE = 14;
/** Milliseconds: before the first word is shown and before the others, and from one word to the next when all of them hop. */
const REVEAL = [300, 620];
const WAVE = 110;

type SentenceRound = Extract<OrderRound, { mode: 'sentence' }>;

export function SentenceStage({ deal, env, api }: StageProps<OrderConfig, SentenceRound> & { deal: Deal }) {
  const { t, n } = useLocale();
  const { cards, tray } = deal;
  const table = useRef<HTMLDivElement>(null);
  const size = useStageSize(table);
  const marks = useMarks(env.speed);
  useLetters();
  /** The words of the line, one after the other. */
  const [row, setRow] = useState<readonly number[]>([]);
  const [isRead, setIsRead] = useState(false);
  const isWhole = row.length === cards.length;
  const next = nextOf(deal, row);

  const drop = ({ pieceId, target }: Drop) => {
    const word = Number(pieceId.split('-')[1]);
    const correct = mayFollow(deal, row, word);
    api.attempt({ question: `word-${row.length}`, correct });
    if (!correct) {
      api.announce(t(S.lookAgain, { name: cards[word].spoken }));
      return false;
    }
    api.sparkle(target?.querySelector('.order-gap') ?? null);
    marks.flash(pieceId, 'correct');
    api.announce(t(S.placeOf, { n: n(row.length + 1), name: cards[word].spoken }));
    setRow([...row, word]);
  };

  /* The whole sentence is read, and its words hop. */
  const read = useEffectEvent(() => api.say(row.map((word) => cards[word].text).join(' ')));
  const wave = useEffectEvent((at: number) => hop(table.current?.querySelectorAll('.order-line-word')[at], env));
  useEffect(() => {
    if (!isWhole || env.reveal) return;
    let isGone = false;
    const timers = cards.map((_, at) => setTimeout(() => wave(at), (450 + at * WAVE) / env.speed));
    // The last word was just said. It may finish.
    const reading = new Promise((done) => timers.push(setTimeout(() => done(read()), 550 / env.speed)));
    void heard(reading, env.speed).then(() => !isGone && setIsRead(true));
    return () => {
      isGone = true;
      timers.forEach(clearTimeout);
    };
  }, [isWhole, env.reveal, env.speed, cards]);
  useEnding(isWhole, isRead, env, api);

  /* The answer: word after word flies into the line. */
  const flying = useRef<{ word: number; from: DOMRect | undefined }>(null);
  const showNext = useEffectEvent(() => {
    flying.current = { word: next, from: table.current?.querySelector(`[data-piece="${cardId(next)}"]`)?.getBoundingClientRect() };
    setRow([...row, next]);
  });
  useEffect(() => {
    if (!env.reveal || isWhole) return;
    const timer = setTimeout(() => showNext(), REVEAL[flying.current ? 1 : 0] / env.speed);
    return () => clearTimeout(timer);
  }, [env.reveal, env.speed, isWhole, row]);
  const land = useEffectEvent(() => {
    if (flying.current) fly(flying.current.from, table.current!.querySelector(`[data-target] [data-piece="${cardId(flying.current.word)}"]`)?.parentElement ?? null, env);
  });
  useLayoutEffect(() => land(), [row]);

  const tellNext = useEffectEvent(() => !isWhole && api.announce(t(S.next, { name: cards[next].spoken })));
  useEffect(() => {
    if (env.hint > 1) tellNext();
  }, [env.hint]);

  /** A word that lies on the line is still read to whoever touches it. */
  const touch = (element: Element, index: number) => {
    if (env.paused || env.reveal || isWhole) return;
    hop(element, env);
    void api.say(cards[index].spoken);
  };

  const isReady = size.width > 0;
  const begin = useEffectEvent(() => enter(table.current!, env));
  useLayoutEffect(() => {
    if (isReady) begin();
  }, [isReady]);

  const room = { width: Math.min(size.width - 2 * EDGE, 1080 * env.scale), height: size.height - 2 * EDGE };
  const plan = isReady ? planWords(room, cards.map(({ text }) => widthInLetters(text)), { min: LETTERS.min, max: Math.round(LETTERS.max * env.scale) }) : null;
  /** After the first hint only a few words are left to choose from. */
  const near = tray.filter((word) => !row.includes(word) && word !== next).slice(0, 2);
  const isDim = (word: number) => env.hint > 0 && !env.reveal && word !== next && !near.includes(word);
  const word = (index: number, isPlaced: boolean) => (
    <DragPiece id={cardId(index)} label={cards[index].spoken} disabled={isPlaced}>
      <span className="order-word" data-state={!isPlaced && env.hint > 1 && index === next ? 'hint' : marks.of(cardId(index))}>
        <span>{cards[index].text}</span>
      </span>
    </DragPiece>
  );

  return (
    <DragArea env={env} api={{ sfx: api.sfx, announce: () => {} }} onPick={(id) => void api.say(cards[Number(id.split('-')[1])].spoken)} onDrop={drop} placeFor={() => LINE} help={t(S.howTo)} className="order-stage">
      <div ref={table} className="order-table order-sentence" data-whole={isWhole || undefined} data-calm={env.reducedMotion || undefined} style={{ padding: EDGE, '--letters': `${plan?.letters}px`, '--lines': plan?.onLine } as CSSProperties}>
        {plan && (
          <>
            <DropTarget id={LINE} label={t(S.line)} accepts={!isWhole} className="order-paper" style={{ maxWidth: room.width }}>
              <ol role="list">
                {row.map((index) => (
                  <li key={index} className="order-line-word" onClick={(event) => touch(event.currentTarget, index)}>
                    {word(index, true)}
                  </li>
                ))}
                {!isWhole && <li className="order-gap" data-strong={env.hint > 0 || undefined} aria-hidden style={{ '--wide': `${widthInLetters(cards[next].text)}em` } as CSSProperties} />}
              </ol>
            </DropTarget>
            <div role="group" aria-label={t(S.cards)} className="order-words" style={{ maxWidth: room.width }}>
              {tray.map((index) => (
                <div key={index} className="order-word-spot" data-card data-dim={isDim(index) || undefined} style={{ '--wide': `${widthInLetters(cards[index].text)}em` } as CSSProperties}>
                  {!row.includes(index) && word(index, false)}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </DragArea>
  );
}
