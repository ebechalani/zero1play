// Words become a sentence. They have no places of their own: each one joins the end of the line, as in writing.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, useEnding, useLater, useMarks, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { mayFollow, nextOf, restOf, type Deal } from './deal.ts';
import type { OrderConfig, OrderRound } from './logic.ts';
import { useLetters, widthInLetters } from './measure.ts';
import { cardId, enter, hop } from './moves.ts';
import { planWords } from './plan.ts';
import { S } from './strings.ts';
import { useAnswer } from './useAnswer.ts';
import { brightOf, useHint } from './useHint.ts';

const LINE = 'line';
/** Pixels: the smallest and the biggest letters. */
const LETTERS = { min: 17, max: 46 };
const EDGE = 14;
/** Milliseconds: from one word to the next when all of them hop. */
const WAVE = 110;
/** Milliseconds: a moment after the last word, a moment to look at the sentence, and how long a voice may take for a word and for a sentence. */
const READING = { before: 550, least: 1300, word: 2000, longest: 12_000 };

type SentenceRound = Extract<OrderRound, { mode: 'sentence' }>;

export function SentenceStage({ deal, env, api }: StageProps<OrderConfig, SentenceRound> & { deal: Deal }) {
  const { t, n } = useLocale();
  const { cards, tray } = deal;
  const table = useRef<HTMLDivElement>(null);
  const size = useStageSize(table);
  const marks = useMarks(env.speed);
  useLetters();
  const { later, wait } = useLater(env.held);
  /** The words that the child has put in the line, one after the other. */
  const [laid, setLaid] = useState<readonly number[]>([]);
  const [isRead, setIsRead] = useState(false);
  const isWhole = laid.length === cards.length;
  const next = nextOf(deal, laid);
  const textOf = (words: readonly number[]) => words.map((word) => cards[word].text).join(' ');
  const rest = restOf(deal, laid);
  const shown = useAnswer({ table, missing: rest, env, onBegin: () => void api.say(textOf([...laid, ...rest])), onStep: () => api.sfx('drop') });
  /** What lies in the line. */
  const row = [...laid, ...rest.slice(0, shown)];
  const glows = useHint({
    done: laid.length,
    isWhole,
    // Who hears the beginning often knows how it goes on.
    question: laid.length === 0 ? S.firstWord : `${textOf(laid)} …`,
    answer: isWhole ? '' : cards[next].spoken,
    told: isWhole ? '' : t(S.next, { name: cards[next].spoken }),
    env,
    api,
  });
  const saying = useRef<Promise<unknown>>(null);

  const pick = (id: string) => {
    saying.current = api.say(cards[Number(id.split('-')[1])].spoken);
  };
  const drop = ({ pieceId, target }: Drop) => {
    const word = Number(pieceId.split('-')[1]);
    const correct = mayFollow(deal, laid, word);
    api.attempt({ question: `word-${laid.length}`, correct });
    if (!correct) {
      api.announce(t(S.lookAgain, { name: cards[word].spoken }));
      return false;
    }
    api.sparkle(target?.querySelector('.order-gap') ?? null);
    marks.flash(pieceId, 'correct');
    api.announce(t(S.placeOf, { n: n(laid.length + 1), name: cards[word].spoken }));
    setLaid([...laid, word]);
  };

  /* When the last word was heard, the whole sentence is read, and its words hop. */
  const wave = (at: number) => hop(table.current?.querySelectorAll('.order-line-word')[at], env);
  const read = useEffectEvent(async (isGone: () => boolean) => {
    const { speed } = env;
    await Promise.race([Promise.all([saying.current, wait(READING.before / speed)]), wait(READING.word)]);
    await wait(0);
    if (isGone()) return;
    cards.forEach((_, at) => later(() => !isGone() && wave(at), (at * WAVE) / speed));
    await Promise.race([Promise.all([api.say(textOf(laid)), wait((READING.least + cards.length * WAVE) / speed)]), wait(READING.longest)]);
    if (!isGone()) setIsRead(true);
  });
  useEffect(() => {
    if (!isWhole) return;
    let isGone = false;
    void read(() => isGone);
    return () => {
      isGone = true;
    };
  }, [isWhole]);
  useEnding(isWhole, isRead, env, api);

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
  const near = tray.filter((word) => !laid.includes(word) && word !== next).slice(0, brightOf(rest.length) - 1);
  const isDim = (word: number) => env.hint > 0 && !env.reveal && word !== next && !near.includes(word);
  const word = (index: number, isPlaced: boolean) => (
    <DragPiece id={cardId(index)} label={cards[index].spoken} disabled={isPlaced}>
      <span className="order-word" data-state={!isPlaced && glows && index === next ? 'hint' : marks.of(cardId(index))}>
        <span>{t(cards[index].text)}</span>
      </span>
    </DragPiece>
  );

  return (
    <DragArea env={env} api={{ sfx: api.sfx, announce: () => {} }} onPick={pick} onDrop={drop} placeFor={() => LINE} help={t(S.howTo)} className="order-stage">
      <div ref={table} className="order-table order-sentence" data-whole={row.length === cards.length || undefined} data-calm={env.reducedMotion || undefined} style={{ padding: EDGE, '--letters': `${plan?.letters}px`, '--lines': plan?.onLine } as CSSProperties}>
        {plan && (
          <>
            <DropTarget id={LINE} label={t(S.line)} accepts={!isWhole} className="order-paper" style={{ maxWidth: room.width }}>
              <ol role="list">
                {row.map((index) => (
                  <li key={index} className="order-line-word" onClick={(event) => touch(event.currentTarget, index)}>
                    {word(index, true)}
                  </li>
                ))}
                {row.length < cards.length && <li className="order-gap" data-strong={env.hint > 0 || undefined} aria-hidden style={{ '--wide': `${widthInLetters(cards[rest[shown]].text)}em` } as CSSProperties} />}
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
