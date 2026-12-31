import { useEffect, useState, type CSSProperties } from 'react';
import { NumberPad, PadStage, useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { twoLeft, type SumsConfig } from './logic.ts';
import { S } from './strings.ts';
import './sums.css';
import './ten.css';
import { Slot, SumPlate, widthOf } from './SumPlate.tsx';
import type { SplitRound } from './ten.ts';
import { FullTens, TenFrame } from './TenFrame.tsx';
import { useTyping } from './useTyping.ts';

const LOOK = 1700;
const STEPS = ['fill', 'rest', 'total'] as const;

/** 8 + 6: two of the six fill up the ten, and four are left. */
export function TenSplit({ round: { a, b, fill, rest, answer }, env, api }: StageProps<SumsConfig, SplitRound>) {
  const { t, n, lang, spoken } = useLocale();
  const answers = [fill, rest, answer];
  const [done, setDone] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const isSolved = done === STEPS.length;
  useEnding(isSolved, isHeard, env, api);
  useEffect(() => {
    if (!isSolved || env.paused) return;
    const timer = setTimeout(() => setHeard(true), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isSolved, env.paused, env.speed]);

  const at = env.reveal ? STEPS.length : done;
  const isAsking = at < STEPS.length && !env.paused;
  const next = a + fill;
  const question = at === 0 ? S.fill : at === 1 ? S.rest : S.total;
  useEffect(() => {
    if (at < STEPS.length) api.announce(t(question, { n: n(next) }));
  }, [at]);
  const typing = useTyping({
    lang, speed: env.speed, answer: isAsking ? answers[at] : null,
    onNumber: (value) => {
      const correct = value === answers[at];
      api.attempt({ question: STEPS[at], correct });
      if (!correct) return;
      api.sfx(at === 0 ? 'drop' : 'count');
      setDone(done + 1);
    },
  });
  const slotOf = (step: number) => <Slot value={at > step ? answers[step] : null} isAsked={at === step} {...(at === step ? { typed: typing.typed, refused: typing.refused } : {})} />;

  const ones = a % 10;
  const ems = widthOf([a, b, answer], 2);
  /** How far the second number stands from the middle of the plate. */
  const under = 1.38 + 0.6 * String(a).length + 0.3 - ems / 2;
  return (
    <PadStage
      kind="numbers"
      pad={<NumberPad paused={!isAsking} enabled={env.hint >= 2 && isAsking ? twoLeft(answers[at]) : undefined} onKey={typing.press} onDelete={typing.erase} onEnter={typing.enter} />}
    >
      <div className="sm-ten" data-way="split">
        <div className="sm-ten-boxes" dir="ltr">
          <FullTens count={(a - ones) / 10} />
          <TenFrame first={ones} second={at > 0 ? fill : 0} falls isFull={at > 0} counted={env.hint > 0 && at === 0 ? { from: ones, to: 10 } : undefined} />
          <TenFrame first={0} second={at > 0 ? rest : b} counted={env.hint > 0 && at > 0 && at < STEPS.length ? { from: 0, to: rest, after: at === 1 ? 0 : next } : undefined} />
        </div>
        <div className="sm-bond" dir="ltr" style={{ '--ems': ems, '--under': `${(under / 0.86).toFixed(2)}em` } as CSSProperties}>
          <SumPlate ems={ems} label={`${t(S.plus, { a: n(a), b: n(b) })}. ${t(question, { n: n(next) })}`} onHear={() => void api.say(spoken(question, { n: next }))}>
            <b>{n(a)}</b> <i>+</i>
            <b className="sm-split">{n(b)}</b>
            <i>=</i>
            {slotOf(2)}
          </SumPlate>
          {/* The second number falls into two parts. */}
          <span className="sm-branches">
            <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden>
              <path d="M50 0C50 22 24 12 24 34M50 0C50 22 76 12 76 34" />
            </svg>
            <span className="sm-branch">{slotOf(0)}</span>
            <i>+</i>
            <span className="sm-branch">{slotOf(1)}</span>
          </span>
        </div>
      </div>
    </PadStage>
  );
}
