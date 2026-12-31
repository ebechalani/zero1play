// Where the cards lie, which of them come closer, and what each of them looks like.
import { useMemo, type CSSProperties, type RefObject } from 'react';
import { PieceGrid, useStageSize, type Marks, type Paint, type PieceState, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { PAINTS } from '../kit/match/drawings.ts';
import { Piece } from '../kit/match/Piece.tsx';
import type { Back } from './backs.ts';
import { arrange, closenessOf, EDGE, lensOver, longestOf, needsTwoLines, sideBySide, snake, spotsIn, widthOf, type Spot } from './board.ts';
import { Card } from './Card.tsx';
import { Glass } from './Glass.tsx';
import type { MemoryCard, Pairing } from './logic.ts';
import { useTour, type Play } from './play.ts';
import { S } from './strings.ts';
import type { Words } from './useWords.ts';

/** Milliseconds between two neighbours when all cards move. */
const RIPPLE = 42;
/** Even on a big board things get this much bigger below the glass, and when the solution points at them. */
const MAGNIFIED = 1.08;
const POINTED = 1.16;
/** Pixels that a name takes away from the picture above it. */
const NAME = 26;
/** Many small things need more room than one. */
const CROWD = 130;
/** Every pair of the solution has a number and one of these colours. */
const PAIR_PAINTS = ['blue', 'coral', 'leaf', 'purple', 'orange', 'turquoise', 'pink', 'yellow'] as const satisfies Paint[];

interface BoardProps {
  box: RefObject<HTMLDivElement | null>;
  dealt: readonly MemoryCard[];
  pairing: Pairing;
  peek: boolean;
  play: Play;
  marks: Marks;
  words: Words;
  back: Back;
  /** The key of the card that can be heard. */
  sounding: string | null;
  /** Nobody has turned a card yet, and somebody should. */
  isInviting: boolean;
  env: StageEnv;
}

export function Board({ box, dealt, pairing, peek, play, marks, words: { nameOf, described, written }, back, sounding, isInviting, env }: BoardProps) {
  const { t, n } = useLocale();
  const { width, height } = useStageSize(box);
  const { cards, table, looking, wave, isClose, advice, isShowing, owners, turn, begin } = play;
  const pairs = useMemo(() => [...new Set(dealt.map(({ resourceId }) => resourceId))], [dealt]);
  const numberOf = ({ key }: MemoryCard) => n(cards.findIndex((card) => card.key === key) + 1);

  const { open, found } = table;
  const isOver = found.length === pairs.length;
  const isFound = ({ resourceId }: MemoryCard) => found.includes(resourceId);
  const isWanted = (card: MemoryCard) => advice?.wanted.includes(card) ?? false;
  const pairOf = ({ resourceId }: MemoryCard) => pairs.indexOf(resourceId);

  /* ---------- Where everything lies ---------- */

  const isWordGame = pairing === 'word' || pairing === 'sum';
  const isNamed = env.showWords && (pairing === 'same' || pairing === 'shadow');
  const letters = isWordGame || isNamed ? longestOf(cards.map(isWordGame ? written : nameOf)) : 0;
  /** Room for the words, instead of the pictures or below them. */
  const words = { width: pairing === 'quantity' ? CROWD : widthOf(letters) * env.scale, height: isNamed ? NAME : 0 };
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
    // In a match the card shows who has found it.
    if (isFound(card)) return mark === 'correct' ? mark : card.resourceId in owners ? 'idle' : 'matched';
    if (open.includes(card)) return mark;
    // "Look for the glow", says the friend, so whatever still matters glows.
    return advice?.lively.includes(card) ? 'hint' : 'idle';
  };
  const isOpen = (card: MemoryCard) => env.reveal || looking !== null || isFound(card) || open.includes(card) || (isShowing && isWanted(card));
  const labelOf = (card: MemoryCard) => {
    if (!isOpen(card)) return t(S.closed, { n: numberOf(card) });
    if (env.reveal) return t(S.solution, { card: described(card, numberOf(card)), pair: n(pairOf(card) + 1) });
    return isFound(card) ? t(S.found, { card: described(card, numberOf(card)) }) : described(card, numberOf(card));
  };
  const ownerOf = (card: MemoryCard) => {
    if (env.reveal) return { sign: n(pairOf(card) + 1), paint: PAIR_PAINTS[pairOf(card) % PAIR_PAINTS.length] };
    const side = owners[card.resourceId];
    return side === undefined ? null : { sign: <Piece side={side} />, paint: PAINTS[side].base as Paint };
  };
  const cardAt = (card: MemoryCard, i: number) => {
    const place = places[near.indexOf(card)];
    return (
      <Card
        key={card.key}
        card={card}
        resource={env.resource(card.resourceId)}
        picture={env.resource(card.pictureId ?? '')}
        aspect={grid.width / grid.height}
        back={back}
        isSounding={sounding === card.key}
        isOpen={isOpen(card)}
        isReady={looking !== null && looking >= cards.length - 2 && !env.reveal && !env.reducedMotion}
        state={stateOf(card)}
        isQuiet={!env.reveal && advice !== null && !isFound(card) && !open.includes(card) && !advice.lively.includes(card)}
        closeUp={place ? { x: place.x - spots[i].x, y: place.y - spots[i].y, scale: closeness } : null}
        nameLines={!isNamed ? 0 : needsTwoLines(nameOf(card), grid.width * usual) ? 2 : 1}
        owner={ownerOf(card)}
        label={labelOf(card)}
        wait={waitAt(spots[i])}
        speed={env.speed}
        calm={env.reducedMotion}
        onPress={() => turn(card)}
      />
    );
  };

  return (
    <div ref={box} className="mem-table" data-over={isOver || undefined} data-invite={(isInviting && !env.reveal && !env.reducedMotion && advice === null) || undefined} onClick={() => begin()} style={{ '--z1-speed': env.speed } as CSSProperties}>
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
