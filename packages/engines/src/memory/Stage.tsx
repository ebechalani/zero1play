import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { heard, PieceGrid, useEnding, useMarks, useStageSize, type Paint, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { haveSameShadow } from '../kit/shadow.ts';
import { backFor } from './backs.ts';
import { arrange, closenessOf, lensOver, longestOf, needsTwoLines, sideBySide, snake, spotsIn, widthOf, type Spot } from './board.ts';
import { Card } from './Card.tsx';
import { Glass } from './Glass.tsx';
import type { MemoryCard, MemoryConfig, MemoryRound } from './logic.ts';
import './memory.css';
import { usePlay, useTour } from './play.ts';
import { S } from './strings.ts';

/** Room for rings and signs around the cards. */
const EDGE = 12;
/** Milliseconds between two neighbours when all cards move. */
const RIPPLE = 42;
/** Even on a big board things get this much bigger below the glass, and when the solution points at them. */
const MAGNIFIED = 1.08;
const POINTED = 1.16;
/** Pixels that a name takes away from the picture above it. */
const NAME = 26;
/** Every pair of the solution has a number and one of these colours. */
const PAIR_PAINTS = ['blue', 'coral', 'leaf', 'purple', 'orange', 'turquoise', 'pink', 'yellow'] as const satisfies Paint[];

export function Stage({ config, round: { cards: dealt, peek }, roundIndex, env, api }: StageProps<MemoryConfig, MemoryRound>) {
  const { t, n, lang } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(box);
  const marks = useMarks(env.speed);
  const back = useMemo(() => backFor(env.theme, roundIndex), [env.theme, roundIndex]);
  const pairs = useMemo(() => [...new Set(dealt.map(({ resourceId }) => resourceId))], [dealt]);

  const nameOf = ({ resourceId }: MemoryCard) => t(env.resource(resourceId)?.name);
  const numberOf = ({ key }: MemoryCard) => n(dealt.findIndex((card) => card.key === key) + 1);
  /** What a screen reader says about a card that lies open. */
  const described = (card: MemoryCard) => {
    const [number, name] = [numberOf(card), nameOf(card)];
    if (!name) return t(S.open, { n: number });
    return t(S.shows, { n: number, name: card.face === 'picture' ? name : t(S[card.face], { name }) });
  };
  /** The name that was said last. The round is over when it has been heard. */
  const saying = useRef<unknown>(null);
  const sayName = ({ resourceId }: MemoryCard) => {
    const resource = env.resource(resourceId);
    if (resource) saying.current = api.sayResource(resource);
  };
  const [isHeard, setHeard] = useState(false);

  const { cards, table, looking, wave, isClose, advice, isShowing, turn, begin } = usePlay({
    dealt,
    peek,
    env,
    api,
    looksAlike: (...both) => {
      const [one, other] = both.map(({ key }) => box.current!.querySelector(`[data-card="${key}"] .mem-side[data-side="front"]`)!);
      return haveSameShadow(one, other);
    },
    on: {
      look: () => api.announce(t(S.look)),
      begin: () => api.announce(t(S.begin)),
      turn: (card) => {
        // It may have shaken its head a moment ago, together with another card.
        marks.set(card.key, 'idle');
        api.announce(described(card));
        if (card.face !== 'shadow') sayName(card);
      },
      again: (card) => {
        api.announce(described(card));
        if (card.face !== 'shadow' || isFound(card)) sayName(card);
      },
      compare: (tried, outcome) => {
        api.announce(t(outcome === 'pair' ? S.pair : S.different, { card: described(tried[1]) }));
        if (outcome === 'explored') return;
        tried.forEach(({ key }) => marks.flash(key, outcome === 'pair' ? 'correct' : 'retry'));
        if (outcome === 'missed') return;
        tried.forEach(({ key }) => api.sparkle(box.current!.querySelector(`[data-card="${key}"] > .mem-lift`)));
        if (tried[1].face === 'shadow') sayName(tried[1]);
      },
      over: () => void heard(saying.current, env.speed).then(() => setHeard(true)),
      help: (level, { wanted, lively }) => api.announce(level > 1 ? wanted.map(described).join('. ') : t(S.among, { cards: new Intl.ListFormat(lang).format(lively.map(numberOf)) })),
    },
  });

  const { open, found } = table;
  const isOver = found.length === pairs.length;
  useEnding(isOver, isHeard, env, api);
  const isFound = ({ resourceId }: MemoryCard) => found.includes(resourceId);
  const isWanted = (card: MemoryCard) => advice?.wanted.includes(card) ?? false;
  const pairOf = ({ resourceId }: MemoryCard) => pairs.indexOf(resourceId);

  /* ---------- Where everything lies ---------- */

  const isWordGame = config.pairing === 'word';
  const isNamed = env.showWords && !isWordGame;
  const letters = isWordGame || isNamed ? longestOf(cards.map(nameOf)) : 0;
  /** Room for the words, instead of the pictures or below them. */
  const words = { width: widthOf(letters) * env.scale, height: isNamed ? NAME : 0 };
  const room = { width: width - 2 * EDGE, height: height - 2 * EDGE };
  const grid = arrange({ count: cards.length, room, scale: env.scale, wordWidth: isWordGame ? words.width : 0 });
  const spots = spotsIn(grid, cards.length, env.dir === 'rtl');

  /** The card below the glass. */
  const seat = looking === null || looking < 0 ? -1 : snake(looking, grid.cols, cards.length);
  const tour = useTour(env.reveal && !env.reducedMotion, pairs.length, env.speed);
  /** One or two cards that the child looks at just now. */
  const near = cards.filter((card, i) => {
    if (env.reveal) return pairOf(card) === tour;
    if (looking !== null) return i === seat && !env.reducedMotion;
    if (open.length > 0 || isShowing) return ((isClose || isShowing) && open.includes(card)) || (isShowing && isWanted(card));
    // Fast children find the next pair while the last one is still being admired.
    return card.resourceId === found.at(-1) && marks.of(card.key) === 'correct';
  });
  const usual = closenessOf(grid, room, words);
  const closeness = env.reveal ? closenessOf(grid, room, words, POINTED) : Math.max(looking === null ? 1 : MAGNIFIED, usual);
  const closeUp = { width: grid.width * closeness, height: grid.height * closeness };
  /** Pictures are drawn for the closest look that they will ever get. */
  const detail = closenessOf(grid, room, words, POINTED);
  const places = sideBySide(near.map((card) => spots[cards.indexOf(card)]), closeUp, room, grid.gap);

  const isEverybody = wave !== null || env.reveal || isOver;
  /** Milliseconds that a card waits when all of them move, one after the other. */
  const waitAt = ({ col, row }: Spot) => {
    const from = spots[wave ?? 0];
    return isEverybody ? ((Math.abs(col - from.col) + Math.abs(row - from.row)) * RIPPLE) / env.speed : 0;
  };

  /* ---------- What every card looks like ---------- */

  const stateOf = (card: MemoryCard): PieceState => {
    if (env.reveal) return 'idle';
    const mark = marks.of(card.key);
    if (isFound(card)) return mark === 'correct' ? mark : 'matched';
    if (open.includes(card)) return mark;
    // "Look for the glow", says the friend, so whatever still matters glows.
    return advice?.lively.includes(card) ? 'hint' : 'idle';
  };
  const isOpen = (card: MemoryCard) => env.reveal || looking !== null || isFound(card) || open.includes(card) || (isShowing && isWanted(card));
  const labelOf = (card: MemoryCard) => {
    if (!isOpen(card)) return t(S.closed, { n: numberOf(card) });
    if (env.reveal) return t(S.solution, { card: described(card), pair: n(pairOf(card) + 1) });
    return isFound(card) ? t(S.found, { card: described(card) }) : described(card);
  };
  const cardAt = (card: MemoryCard, i: number) => {
    const place = places[near.indexOf(card)];
    return (
      <Card
        key={card.key}
        card={card}
        resource={env.resource(card.resourceId)}
        back={back}
        isOpen={isOpen(card)}
        isReady={looking !== null && looking >= cards.length - 2 && !env.reveal && !env.reducedMotion}
        state={stateOf(card)}
        isQuiet={!env.reveal && advice !== null && !isFound(card) && !open.includes(card) && !advice.lively.includes(card)}
        closeUp={place ? { x: place.x - spots[i].x, y: place.y - spots[i].y, scale: closeness } : null}
        nameLines={!isNamed ? 0 : needsTwoLines(nameOf(card), grid.width * usual) ? 2 : 1}
        pair={env.reveal ? { number: pairOf(card) + 1, paint: PAIR_PAINTS[pairOf(card) % PAIR_PAINTS.length] } : null}
        label={labelOf(card)}
        wait={waitAt(spots[i])}
        speed={env.speed}
        calm={env.reducedMotion}
        onPress={() => turn(card)}
      />
    );
  };

  return (
    <div ref={box} className="mem-table" data-over={isOver || undefined} onClick={() => begin()} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {grid.width > 0 && (
        <>
          <PieceGrid grid={grid} style={{ '--near': usual, '--z1-detail': detail } as CSSProperties}>
            {cards.map(cardAt)}
          </PieceGrid>
          {peek && (
            <Glass
              place={places[0] ?? { x: 0, y: 0 }}
              lens={lensOver(closeUp, isWordGame ? letters : 0)}
              isWaiting={seat < 0}
              isGone={looking === null || env.reveal || (env.reducedMotion && looking >= 0)}
            />
          )}
        </>
      )}
    </div>
  );
}
