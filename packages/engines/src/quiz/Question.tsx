// A question with answers to choose from: those of the teacher, and the ready-made ones about the world.
import { useEffect, useEffectEvent, useMemo, useState, type CSSProperties } from 'react';
import { Picture, Tile, useEnding, useMarks, useStageSize, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { askOf, type Answer } from './ask.ts';
import { Board, BoardButton } from './Board.tsx';
import { lineHeightOf, useMeasure } from './letters.ts';
import type { QuizConfig } from './logic.ts';
import type { OwnRound, WorldRound } from './plan.ts';
import { badgeOf, fontFor, gapOf, planQuestion, textRoom } from './room.ts';
import { S } from './strings.ts';
import { tell, useEntrance, useFirstFocus, useKeys, useReader } from './talk.ts';

/** Around the stage, for rings and signs. */
const EDGE = 10;
const LETTERS = { latin: 'ABCDEF', arabic: 'أبجدهو' };

export function QuestionStage({ config, round, env, api }: StageProps<QuizConfig, OwnRound | WorldRound>) {
  const { t, n, listOf, lang, dir } = useLocale();
  const ask = useMemo(() => askOf(round, lang), [round, lang]);
  const { rightId, answers } = ask;
  const [isOver, setOver] = useState(false);
  const [isTold, setTold] = useState(false);
  const isShown = isOver || env.reveal;
  const isOpen = !isShown && !env.paused;
  const marks = useMarks(env.speed);
  /** Answers that were tried or taken away. They stay to be read, and step back. */
  const [tried, setTried] = useState<readonly string[]>([]);
  const [gone, setGone] = useState<readonly string[]>([]);
  const [glows, setGlows] = useState(false);
  // A voice for one language cannot read another one.
  const canRead = ask.lang === lang;
  /** As it stands on the board: with the digits of this class, and without vowel marks for whoever wants none. */
  const shown = (text: string) => t(text).replace(/\d/g, (digit) => n(Number(digit)));

  const reader = useReader({ parts: [ask.question, ...answers.map(({ text }) => text)], isAuto: config.aloud && canRead, isOpen, speed: env.speed, api });
  useEnding(isOver, isTold, env, api);

  /* ---------- Answers ---------- */

  const choose = ({ id, text }: Answer, tile: HTMLElement) => {
    if (!isOpen || gone.includes(id) || tried.includes(id)) return;
    reader.stop();
    const correct = id === rightId;
    api.attempt({ question: 'answer', correct });
    if (!correct) {
      marks.flash(id, 'retry');
      setTried([...tried, id]);
      return;
    }
    setOver(true);
    api.sparkle(tile);
    api.announce([t(S.right, { answer: text }), ask.fact].filter(Boolean).join(' '));
  };
  const right = answers.find(({ id }) => id === rightId)!;
  const finish = useEffectEvent(async () => {
    // Whoever is shown the answer hears just that. There are seconds, not minutes, and the question has to stay beside it.
    const more = (isOver && ask.fact) || right.text;
    // An own answer in another language is only read with the eyes.
    if (canRead) await tell(api, more, env.speed);
    setTold(true);
  });
  useEffect(() => {
    // Nobody talks behind an open menu.
    if (!isShown || isTold || (env.paused && !env.reveal)) return;
    const timer = setTimeout(() => void finish(), 700 / env.speed);
    return () => clearTimeout(timer);
  }, [isShown, isTold, env.paused, env.reveal, env.speed]);

  /* ---------- Hints ---------- */

  const help = useEffectEvent((hint: number) => {
    if (isShown) return;
    const open = answers.filter(({ id }) => id !== rightId && !gone.includes(id) && !tried.includes(id)).map(({ id }) => id);
    // The first hint takes one away, the second leaves two. When there are only two, the right one glows.
    if (open.length < 2) return setGlows(true);
    const away = open.slice(hint > 1 ? 1 : open.length - 1);
    setGone([...gone, ...away]);
    const left = answers.filter(({ id }) => id === rightId || (open.includes(id) && !away.includes(id)));
    api.announce(t(S.left, { answers: listOf(left.map(({ text }) => text)) }));
  });
  useEffect(() => {
    if (env.hint > 0) help(env.hint);
  }, [env.hint]);

  const stateOf = (id: string): PieceState => {
    if (isShown) return id === rightId ? 'correct' : 'disabled';
    const mark = marks.of(id);
    if (mark !== 'idle') return mark;
    if (gone.includes(id) || tried.includes(id)) return 'disabled';
    return glows && id === rightId ? 'hint' : 'idle';
  };

  /* ---------- Room ---------- */

  const measure = useMeasure();
  const line = lineHeightOf(ask.lang);
  const arePictures = answers.every(({ picture }) => picture && env.resource(picture));
  const picture = ask.picture ? env.resource(ask.picture) : undefined;
  const keys = useKeys();
  const { width, height } = useStageSize(keys.ref);
  const question = shown(ask.question);
  const plan = useMemo(() => {
    if (width === 0) return null;
    return planQuestion({
      width: width - 2 * EDGE, height: height - 2 * EDGE, question, answers: answers.map(({ text }) => t(text)),
      hasPicture: picture !== undefined, arePictures, line, scale: env.scale, measure,
    });
  }, [width, height, question, answers, t, picture, arePictures, line, env.scale, measure]);
  useEntrance(keys.ref, plan !== null, env);
  useFirstFocus(keys.ref, plan !== null);
  if (!plan) return <div className="quiz-stage" {...keys} />;

  const { board, font, card, answerFont } = plan;
  const fact = isOver ? ask.fact : undefined;
  const says = fact ? shown(fact) : question;
  const saysFont = fact ? fontFor([says], { ...textRoom(board, plan.picture) }, line, font, measure) : font;
  return (
    <div className="quiz-stage" {...keys} onKeyDown={walkWithArrows} style={{ '--z1-speed': env.speed } as CSSProperties}>
      <div className="quiz-table" data-beside={plan.isBeside || undefined} style={{ gap: gapOf({ width, height }) }}>
        <div data-pop>
          <Board size={board} isGlad={isShown}>
            {plan.picture > 0 && <Picture resource={picture} alt="" className="quiz-picture" style={{ width: plan.picture }} />}
            <p key={says} className="quiz-says" lang={ask.lang} dir={ask.lang === 'ar' ? 'rtl' : 'ltr'} data-spoken={reader.at === 0 || undefined} data-fact={fact !== undefined || undefined} style={{ fontSize: saysFont, lineHeight: line }}>
              {says}
            </p>
            {isOver && !isTold && ask.fact ? (
              <BoardButton board={board} icon="forward" color="leaf" label={t(S.onward)} onPress={() => setTold(true)} />
            ) : canRead && !isShown ? (
              <BoardButton board={board} icon="sound" color="yellow" label={t(S.hear)} isBusy={reader.at !== null} onPress={() => isOpen && reader.read()} />
            ) : (
              <span className="quiz-no-button" />
            )}
          </Board>
        </div>
        <div role="group" aria-label={t(S.answers)} className="quiz-answers" dir={dir} style={{ width: plan.cols * card.width + (plan.cols - 1) * plan.gap, gap: plan.gap }}>
          {answers.map((answer, i) => (
            <span key={answer.id} data-pop data-answer={answer.id} data-spoken={reader.at === i + 1 || undefined}>
              <Tile
                state={stateOf(answer.id)}
                size={card}
                onPress={(tile) => choose(answer, tile)}
                className={arePictures ? 'quiz-card quiz-card-picture' : 'quiz-card'}
                style={{ '--badge': `${badgeOf(card)}px`, '--answer-picture': `${plan.answerPicture}px`, fontSize: answerFont, '--answer-line': arePictures && line < 1.5 ? 1.05 : line } as CSSProperties}
              >
                {arePictures ? (
                  <Picture resource={env.resource(answer.picture!)} alt="" />
                ) : (
                  <b className="quiz-badge" data-tone={i} aria-hidden>
                    <span>{(lang === 'ar' ? LETTERS.arabic : LETTERS.latin)[i]}</span>
                  </b>
                )}
                <span lang={ask.lang} dir="auto">{shown(answer.text)}</span>
              </Tile>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
