// Word detectives: a sentence lies there as a row of cards, and the words of one class are looked for.
import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { Tile, useEnding, useMarks, useStageSize, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import type { LocalizedText } from '@zero1/core';
import { sentenceOf, wordsOf } from './ask.ts';
import { Board, BoardButton } from './Board.tsx';
import { lineHeightOf, useMeasure } from './letters.ts';
import type { QuizConfig } from './logic.ts';
import type { GrammarRound } from './plan.ts';
import { fontFor, gapOf, planSentence, signOf, textRoom } from './room.ts';
import { ClassSign, TONES } from './Sign.tsx';
import { CLASS_WORDS, S } from './strings.ts';
import { tell, useEntrance, useFirstFocus, useKeys, useReader } from './talk.ts';

const EDGE = 10;
/** Milliseconds for which the board tells what another word is. */
const ASIDE = 3200;

export function GrammarStage({ config, round, env, api }: StageProps<QuizConfig, GrammarRound>) {
  const { t, spoken, n, dir, lang } = useLocale();
  const words = useMemo(() => wordsOf(round), [round]);
  /** What stands on the cards. */
  const cards = useMemo(() => words.map(({ text, after }) => t(text + after)), [words, t]);
  const { ask } = round;
  const targets = useMemo(() => words.flatMap(({ kind }, i) => (kind === ask ? i : [])), [words, ask]);
  const texts = CLASS_WORDS[ask];
  const question = targets.length > 1 ? texts.all : texts.one;

  const [found, setFound] = useState<readonly number[]>([]);
  const [isTold, setTold] = useState(false);
  const [quiet, setQuiet] = useState<readonly number[]>([]);
  const [isAside, setAside] = useState<{ text: LocalizedText; word: string } | null>(null);
  const marks = useMarks(env.speed);
  const isOver = found.length === targets.length;
  const isShown = isOver || env.reveal;
  const isOpen = !isShown && !env.paused;
  const reader = useReader({ parts: [spoken(question), sentenceOf(words)], isAuto: config.aloud, isOpen, speed: env.speed, api });
  useEnding(isOver, isTold, env, api);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const explain = (text: LocalizedText, word: string) => {
    setAside({ text, word });
    api.announce(t(text, { word }));
    void api.say(spoken(text, { word }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAside(null), ASIDE / env.speed);
  };

  const touch = (index: number, tile: HTMLElement) => {
    if (!isOpen || found.includes(index) || quiet.includes(index)) return;
    reader.stop();
    const { kind, text } = words[index];
    const correct = kind === ask;
    // One question for each word to find. Which of them was meant with a miss, nobody knows: the next one.
    api.attempt({ question: `word ${found.length + 1}`, correct });
    if (!correct) {
      marks.flash(String(index), 'retry');
      if (kind) explain(CLASS_WORDS[kind].is, text);
      return;
    }
    setAside(null);
    api.sparkle(tile);
    setFound([...found, index]);
    api.announce(t(texts.is, { word: text }));
  };
  const finish = useEffectEvent(async () => {
    await tell(api, sentenceOf(words), env.speed);
    setTold(true);
  });
  useEffect(() => {
    // Nobody talks behind an open menu.
    if (!isShown || isTold || (env.paused && !env.reveal)) return;
    const pause = setTimeout(() => void finish(), 600 / env.speed);
    return () => clearTimeout(pause);
  }, [isShown, isTold, env.paused, env.reveal, env.speed]);

  /* ---------- Hints: how many there are and what they do, and then only one word too many ---------- */

  const help = useEffectEvent((hint: number) => {
    if (isShown) return;
    const count = `${t(S.thereAre, { count: n(targets.length) })} ${t(texts.about)}`;
    api.announce(count);
    void api.say(`${spoken(S.thereAre, { count: targets.length })} ${spoken(texts.about)}`);
    if (hint < 2) return;
    const others = words.flatMap((_, i) => (targets.includes(i) ? [] : i));
    // The one that stays is the longest: it is the most likely to be taken for the right one.
    const stays = others.reduce((best, i) => (words[i].text.length > words[best].text.length ? i : best), others[0]);
    setQuiet(others.filter((i) => i !== stays));
  });
  useEffect(() => {
    if (env.hint > 0) help(env.hint);
  }, [env.hint]);

  const isRight = (index: number) => found.includes(index) || (env.reveal && targets.includes(index));
  const stateOf = (index: number): PieceState => {
    if (isRight(index)) return 'correct';
    if (isShown) return 'idle';
    const mark = marks.of(String(index));
    return mark === 'idle' && quiet.includes(index) ? 'disabled' : mark;
  };

  /* ---------- Room ---------- */

  const measure = useMeasure();
  const line = lineHeightOf(lang);
  const keys = useKeys();
  const { width, height } = useStageSize(keys.ref);
  const asks = t(question);
  const plan = useMemo(() => {
    if (width === 0) return null;
    return planSentence({ width: width - 2 * EDGE, height: height - 2 * EDGE, sayings: [asks], words: cards, line, scale: env.scale, measure });
  }, [width, height, asks, cards, line, env.scale, measure]);
  useEntrance(keys.ref, plan !== null, env);
  useFirstFocus(keys.ref, plan !== null);
  if (!plan) return <div className="quiz-stage" {...keys} />;

  const { board } = plan;
  const isHelped = env.hint > 0;
  const says = isAside ? t(isAside.text, { word: isAside.word }) : isHelped && !isShown ? t(texts.about) : asks;
  const room = textRoom(board, signOf(board));
  const beads = isHelped || isShown || targets.length === 1 ? targets.length : Math.min(targets.length, found.length + 1);
  const isMore = !isHelped && !isShown && targets.length > 1;
  return (
    <div className="quiz-stage" {...keys} onKeyDown={walkWithArrows} style={{ '--z1-speed': env.speed } as CSSProperties}>
      <div className="quiz-table" data-beside={plan.isBeside || undefined} style={{ gap: gapOf({ width, height }) }}>
        <div data-pop>
          <Board size={board} isGlad={isShown}>
            <ClassSign kind={ask} size={signOf(board)} />
            <div className="quiz-words">
              <p key={says} className="quiz-says" style={{ fontSize: fontFor([says], { ...room, height: room.height * 0.74 }, line, plan.font, measure), lineHeight: line }}>
                {says}
              </p>
              <span className="quiz-beads" role="img" aria-label={isHelped ? t(S.foundOf, { n: n(found.length), count: n(targets.length) }) : t(S.found, { n: n(found.length) })} style={{ '--bead': `${Math.min(46, Math.max(20, room.height * 0.24))}px` } as CSSProperties}>
                {Array.from({ length: beads }, (_, i) => (
                  <i key={i} data-paint={TONES[ask]} className="z1-paint" data-full={i < found.length || env.reveal || undefined} data-more={(isMore && i === found.length) || undefined}>
                    {(i < found.length || env.reveal) && <Icon name="check" />}
                  </i>
                ))}
              </span>
            </div>
            {isShown ? <span className="quiz-no-button" /> : <BoardButton board={board} icon="sound" color="yellow" label={t(S.hear)} isBusy={reader.at !== null} onPress={() => isOpen && reader.read()} />}
          </Board>
        </div>
        <div role="group" aria-label={t(S.sentence)} className="quiz-sentence" dir={dir} style={{ gap: plan.gap }}>
          {plan.rows.map((row) => (
            <div key={row[0]} style={{ gap: plan.gap }}>
              {row.map((i) => (
                <span key={i} data-pop data-word={i} data-spoken={reader.at === 1 || undefined}>
                  <Tile
                    state={stateOf(i)}
                    paint={isRight(i) ? TONES[ask] : 'white'}
                    size={{ width: plan.widths[i], height: plan.cardHeight }}
                    className="quiz-word"
                    style={{ fontSize: plan.wordFont }}
                    onPress={(tile) => touch(i, tile)}
                  >
                    <span>{cards[i]}</span>
                  </Tile>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
