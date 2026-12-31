// What happens to the cards of a round, and what is said and shown about it, for one player and for two.
import { useMemo, useRef, type RefObject } from 'react';
import { useMarks, type Marks, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Side } from '../kit/match/rules.ts';
import { haveSameShadow } from '../kit/shadow.ts';
import type { MemoryCard, MemoryConfig, MemoryRound } from './logic.ts';
import { usePlay, type Play } from './play.ts';
import { S } from './strings.ts';
import { listenFor, useListening } from './useListening.ts';
import { useWords, type Words } from './useWords.ts';

interface CardsOptions extends Pick<StageProps<MemoryConfig, MemoryRound>, 'config' | 'round' | 'env' | 'api'> {
  /** Only when two play: who begins, and the side of the child, unless both are children. */
  begins?: Side;
  child?: Side;
  /** Somebody has to wait for the other one. */
  onWait?(): void;
  /** All pairs are found. `saying` ends when the last name was heard. */
  onOver?(saying: unknown): void;
}

export interface Cards {
  box: RefObject<HTMLDivElement | null>;
  play: Play;
  marks: Marks;
  words: Words;
  sounding: string | null;
}

export function useCards({ config, round: { cards: dealt, peek }, env, api, begins, child, onWait, onOver }: CardsOptions): Cards {
  const { t, n, lang } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const marks = useMarks(env.speed);
  const { sounding, listen } = useListening(env, api);
  const words = useWords(env, api, listen);
  /** What was said last. The round is over when it has been heard. */
  const saying = useRef<unknown>(null);
  const say = (card: MemoryCard) => void (saying.current = words.say(card));
  const find = (key: string, part: string) => box.current!.querySelector(`[data-card="${key}"] ${part}`)!;

  const play: Play = usePlay({
    dealt, peek, begins, child, env, api,
    listen: listenFor(config),
    looksAlike: (one, other) => haveSameShadow(find(one.key, '.mem-side[data-side="front"]'), find(other.key, '.mem-side[data-side="front"]')),
    on: {
      look: () => api.announce(t(S.look)),
      begin: () => api.announce(t(S.begin)),
      turn: (card) => {
        // It may have shaken its head a moment ago, together with another card.
        marks.set(card.key, 'idle');
        api.announce(described(card));
        if (!words.isSilent(card)) say(card);
      },
      again: (card) => {
        if (sounding === card.key) return;
        api.announce(described(card));
        if (!words.isSilent(card) || play.table.found.includes(card.resourceId)) say(card);
      },
      compare: (tried, outcome) => {
        api.announce(t(outcome === 'pair' ? S.pair : S.different, { card: described(tried[1]!) }));
        if (outcome === 'explored') return;
        const isMatch = begins !== undefined;
        // In a match nobody has made a mistake: it is just somebody else’s turn.
        if (outcome === 'missed') return isMatch ? undefined : tried.forEach(({ key }) => marks.flash(key, 'retry'));
        tried.forEach(({ key }) => {
          marks.flash(key, 'correct');
          api.sparkle(find(key, '> .mem-lift'));
        });
        if (isMatch) api.sfx('star');
        if (words.isSilent(tried[1]!)) say(tried[1]!);
      },
      wait: onWait,
      over: () => onOver?.(saying.current),
      help: (level, { wanted, lively }) => api.announce(level > 1 ? wanted.map(described).join('. ') : t(S.among, { cards: new Intl.ListFormat(lang).format(lively.map(numberOf)) })),
    },
  });
  const order = useMemo(() => new Map(play.cards.map(({ key }, i) => [key, i + 1])), [play.cards]);
  const numberOf = ({ key }: MemoryCard) => n(order.get(key) ?? 0);
  const described = (card: MemoryCard) => words.described(card, numberOf(card));

  return { box, play, marks, words, sounding };
}
