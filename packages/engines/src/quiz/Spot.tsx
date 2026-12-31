// Quick eyes: windows open for a moment, one after the other, and there is a word in each. Which ones were there?
import { useEffect, useEffectEvent, useMemo, useState, type CSSProperties } from 'react';
import { FitText, Picture, useEnding, useMarks, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx, RoundButton, ToyButton } from '@zero1/ui';
import { Board } from './Board.tsx';
import { lineHeightOf, useMeasure } from './letters.ts';
import type { QuizConfig } from './logic.ts';
import type { SpotRound } from './plan.ts';
import { gapOf, planWindows } from './room.ts';
import { S } from './strings.ts';
import { tell, useEntrance, useFirstFocus, useKeys } from './talk.ts';

const EDGE = 10;
/** Every window has a note of its own, going up. That is no clock: it only sings. */
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];
/** Milliseconds: from the button to the first word. */
const BREATH = 700;

type Phase = 'ready' | 'running' | 'asking' | 'over';

export function SpotStage({ round, env, api }: StageProps<QuizConfig, SpotRound>) {
  const { t, spoken, lang, dir } = useLocale();
  const { wordIds, asks, direction } = round;
  const [phase, setPhase] = useState<Phase>('ready');
  /** The window that is open while the words run. -1 before the first one. */
  const [at, setAt] = useState(-1);
  const [asked, setAsked] = useState(0);
  /** What was said about a word that was asked for. */
  const [told, setTold] = useState<'here' | 'nowhere' | null>(null);
  const [isTold, setHeard] = useState(false);
  const [isMissed, setMissed] = useState(false);
  const marks = useMarks(env.speed);
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const spokenName = (id: string) => spoken(env.resource(id)?.name);
  const isShown = phase === 'over' || env.reveal;
  const isOpen = !isShown && !env.paused;
  /** With the first hint the words stay longer, with the second one the windows stay open. */
  const ms = (round.ms * (env.hint > 0 ? 1.8 : 1)) / env.speed;
  const staysOpen = env.hint > 1 && phase === 'asking';
  useEnding(phase === 'over', isTold, env, api);

  const ask = asks[Math.min(asked, asks.length - 1)];

  /* ---------- The words run ---------- */

  const start = () => {
    if (!isOpen || phase === 'running' || told) return;
    setAt(-1);
    setMissed(false);
    setPhase('running');
    api.mascot('surprised', 1200);
  };
  const next = useEffectEvent(() => {
    if (at + 1 === wordIds.length) {
      setPhase('asking');
      return setAt(-1);
    }
    setAt(at + 1);
    api.note(SCALE[(at + 1) % SCALE.length], { instrument: 'marimba', seconds: 0.4, volume: 0.45 });
    api.announce(nameOf(wordIds[at + 1]));
  });
  useEffect(() => {
    // Whoever pauses the game sees the word again that was there.
    if (phase !== 'running' || !isOpen) return;
    const timer = setTimeout(next, at === -1 ? BREATH / env.speed : ms);
    return () => clearTimeout(timer);
  }, [phase, isOpen, at, ms, env.speed]);

  /* ---------- The questions ---------- */

  const sayQuestion = useEffectEvent(() => void api.say(spoken(S.seen, { word: spokenName(ask.id) })));
  useEffect(() => {
    if (phase !== 'asking' || !isOpen || told) return;
    const timer = setTimeout(sayQuestion, 350 / env.speed);
    return () => clearTimeout(timer);
  }, [phase, isOpen, asked, told, env.speed]);

  const answer = (seen: boolean, button: HTMLElement) => {
    if (!isOpen || phase !== 'asking' || told) return;
    const correct = seen === ask.seen;
    api.attempt({ question: `word ${asked + 1}`, correct, resourceId: ask.id });
    if (!correct) {
      marks.flash(seen ? 'yes' : 'no', 'retry');
      return setMissed(true);
    }
    marks.set(seen ? 'yes' : 'no', 'correct');
    api.sparkle(button);
    setMissed(false);
    setTold(ask.seen ? 'here' : 'nowhere');
    api.announce(t(ask.seen ? S.here : S.nowhere, { word: nameOf(ask.id) }));
  };
  const goOn = useEffectEvent(async () => {
    const isLast = asked + 1 === asks.length;
    // The windows show whether it was true, and there is time to look.
    await tell(api, spoken(ask.seen ? S.here : S.nowhere, { word: spokenName(ask.id) }), env.speed);
    if (isLast) {
      setPhase('over');
      return setHeard(true);
    }
    marks.clear();
    setTold(null);
    setAsked(asked + 1);
  });
  useEffect(() => {
    if (told) void goOn();
  }, [told]);

  /** What there is to say about the word: that it was here, that it was not, or still only the question. */
  const verdict = env.reveal ? (ask.seen ? 'here' : 'nowhere') : told;
  const sayAnswer = useEffectEvent(() => void api.say(spoken(ask.seen ? S.here : S.nowhere, { word: spokenName(ask.id) })));
  useEffect(() => {
    if (env.reveal) sayAnswer();
  }, [env.reveal]);

  const isWindowOpen = (index: number) => {
    if (phase === 'running') return index === at;
    if (staysOpen || isShown || told === 'nowhere') return true;
    return asks.some(({ id }, i) => id === wordIds[index] && (i < asked || (i === asked && told === 'here')));
  };
  const isAnswer = (index: number) => ask.id === wordIds[index] && (told === 'here' || env.reveal);

  /* ---------- Room ---------- */

  const measure = useMeasure();
  const line = lineHeightOf(lang);
  const keys = useKeys();
  const { width, height } = useStageSize(keys.ref);
  const names = wordIds.map(nameOf).join('\n');
  const plan = useMemo(() => {
    if (width === 0) return null;
    return planWindows({ width: width - 2 * EDGE, height: height - 2 * EDGE, words: names.split('\n'), direction, line, scale: env.scale, measure });
  }, [width, height, names, direction, line, env.scale, measure]);
  useEntrance(keys.ref, plan !== null, env);
  useFirstFocus(keys.ref, plan !== null && phase);
  if (!plan) return <div className="quiz-stage" {...keys} />;

  const { panel, board, font } = plan;
  const isAsking = phase === 'asking' || phase === 'over' || env.reveal;
  const showsYes = env.reveal ? ask.seen : marks.of('yes') === 'correct';
  const showsNo = env.reveal ? !ask.seen : marks.of('no') === 'correct';
  const isNarrow = panel.width < 520;
  // Three buttons stand side by side, so a narrow panel has smaller ones. In a slim one, the third stands below.
  const isSlim = panel.width < 300;
  const cap = Math.min(76, Math.max(44, Math.min(panel.height * 0.36, panel.width * (isSlim ? 0.21 : isNarrow ? 0.155 : 0.2))));
  return (
    <div className="quiz-stage" {...keys} style={{ '--z1-speed': env.speed } as CSSProperties}>
      <div className="quiz-table" data-beside={plan.isBeside || undefined} style={{ gap: gapOf({ width, height }) }}>
        <div data-pop>
          <Board size={board} isDark isGlad={phase === 'over' || env.reveal}>
            <div role="group" aria-label={t(S.list)} className="quiz-windows" data-direction={direction} dir={dir} style={{ '--window-w': `${plan.window.width}px`, '--window-h': `${plan.window.height}px`, '--cols': plan.cols, '--rows': Math.ceil(wordIds.length / plan.cols), gap: plan.gap, width: plan.cols * plan.window.width + (plan.cols - 1) * plan.gap + 1, fontSize: font, lineHeight: line } as CSSProperties}>
              {wordIds.map((id, i) => {
                const isOpenNow = isWindowOpen(i);
                return (
                  <span key={id} className="quiz-window" data-open={isOpenNow || undefined} data-right={isAnswer(i) || undefined}>
                    <b aria-hidden={!isOpenNow}>{isOpenNow && nameOf(id)}</b>
                  </span>
                );
              })}
            </div>
          </Board>
        </div>
        <div className={cx('quiz-panel', isNarrow && 'quiz-panel-narrow', isSlim && 'quiz-panel-slim')} style={{ width: panel.width, height: panel.height, '--size': `${cap}px` } as CSSProperties}>
          {isAsking ? (
            <>
              <div className="quiz-seen">
                <Picture resource={env.resource(ask.id)} alt="" />
                <FitText className="quiz-seen-words">{t(verdict ? S[verdict] : S.seen, { word: nameOf(ask.id) })}</FitText>
              </div>
              <div className="quiz-choices">
                <span data-mark={marks.of('yes')} data-chosen={showsYes || undefined}>
                  <ToyButton icon="check" color="leaf" sound={null} data-first onClick={(event) => answer(true, event.currentTarget)}>{t(S.yes)}</ToyButton>
                </span>
                <span data-mark={marks.of('no')} data-chosen={showsNo || undefined}>
                  <ToyButton icon="close" color="coral" sound={null} onClick={(event) => answer(false, event.currentTarget)}>{t(S.no)}</ToyButton>
                </span>
                <span data-wanted={(isMissed || (env.hint === 1 && !told)) || undefined}>
                  <RoundButton icon="repeat" label={t(S.again)} color="yellow" onClick={start} />
                </span>
              </div>
            </>
          ) : phase === 'ready' ? (
            <span className="quiz-start">
              <ToyButton icon="play" color="yellow" data-first onClick={start}>{t(S.start)}</ToyButton>
            </span>
          ) : (
            <FitText className="quiz-watch">{t(S.watch)}</FitText>
          )}
        </div>
      </div>
    </div>
  );
}
