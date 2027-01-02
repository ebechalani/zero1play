import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { heard, UNKNOWN, useEnding, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { AnswerStage } from './AnswerStage.tsx';
import { HouseToy, type HouseToyProps } from './HouseToy.tsx';
import type { NumberLineConfig } from './logic.ts';
import { S } from './strings.ts';
import { toldAfter, type StreetRound } from './street.ts';
import { TUNE } from './tune.ts';
import { useAnswer } from './useAnswer.ts';

/** A house is so much wider than high. */
const SHAPE = 120 / 176;

/** Which number lives before, after or between? */
export function Street({ round: { houses, gaps, step, choices, answer: kind }, env, api }: StageProps<NumberLineConfig, StreetRound>) {
  const { t, n, listOf } = useLocale();
  const [found, setFound] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [isHeard, setHeard] = useState(false);
  const isDone = found.length === gaps.length;
  useEnding(isDone, isHeard, env, api);

  const open = gaps.filter((gap) => !found.includes(gap));
  const active = chosen !== null && open.includes(chosen) ? chosen : (open[0] ?? null);
  const answer = active === null ? null : houses[active];
  const street = useRef<HTMLDivElement>(null);
  const hop = (house: number) => {
    const toy = street.current?.querySelectorAll('.nl-house')[house]?.firstElementChild;
    if (!env.reducedMotion) toy?.animate([{ transform: 'none' }, { transform: 'scale(1.06, .92)', offset: 0.25 }, { transform: 'translateY(-7%) scale(.97, 1.04)', offset: 0.55 }, { transform: 'none' }], { duration: 420 / env.speed, easing: 'ease-out' });
    api.note(TUNE[house * 2], { instrument: 'xylophone', seconds: 0.5 });
  };

  const answering = useAnswer({
    env,
    answer,
    also: open.map((gap) => houses[gap]),
    onAnswer: (value, tile) => {
      // With two empty houses a number may also belong to the other one.
      const at = open.find((gap) => houses[gap] === value);
      api.attempt({ question: `house ${at ?? active}`, correct: at !== undefined });
      if (at === undefined) return false;
      const next = [...found, at];
      setFound(next);
      setChosen(null);
      api.sparkle(street.current?.querySelectorAll('.nl-house')[at] ?? tile);
      if (next.length < gaps.length) void api.say(String(value));
      else void heard(api.say(listOf(toldAfter(houses, at).map(String))), env.speed).then(() => setHeard(true));
      return true;
    },
  });

  const touch = (house: number) => {
    if (env.paused || env.reveal) return;
    hop(house);
    if (open.includes(house)) setChosen(house);
    else if (!isDone) void api.say(String(houses[house]));
  };

  const signOf = (house: number): Pick<HouseToyProps, 'look' | 'text'> => {
    if (!gaps.includes(house)) return { look: 'known', text: n(houses[house]) };
    if (found.includes(house) || env.reveal) return { look: 'right', text: n(houses[house]) };
    if (house !== active) return { look: 'later', text: t(UNKNOWN) };
    if (answering.refused !== null) return { look: 'refused', text: n(answering.refused) };
    return answering.typed ? { look: 'typed', text: n(Number(answering.typed)) } : { look: 'asked', text: t(UNKNOWN) };
  };

  return (
    <AnswerStage env={env} kind={kind} answering={answering} answer={answer} values={choices} used={found.map((gap) => houses[gap])}>
      <StreetBox count={houses.length} label={t(S.street)}>
        <div ref={street} className="nl-houses">
          {houses.map((value, i) => {
            const sign = signOf(i);
            const isKnown = sign.look === 'known' || sign.look === 'right';
            return <House key={i} place={i} isLit={isKnown} {...sign} label={isKnown ? t(S.house, { n: n(value) }) : t(S.empty)} onTouch={() => touch(i)} />;
          })}
        </div>
        <Pavement count={houses.length} step={step} before={houses[0] - step} after={houses.at(-1)! + step} isTelling={answering.help > 0 || env.reveal} />
      </StreetBox>
    </AnswerStage>
  );
}

/** Gives the houses their size, so that all of them fit. */
function StreetBox({ count, label, children }: { count: number; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(ref);
  const path = Math.min(72, Math.max(34, height * 0.15));
  const house = Math.max(0, Math.floor(Math.min((width - 12) / (count + 0.12), (height - path) * SHAPE, 300)));
  return (
    <div ref={ref} className="nl-street" role="group" aria-label={label} style={{ '--house': `${house}px`, '--path': `${path}px`, '--count': count } as CSSProperties}>
      {house > 0 && children}
    </div>
  );
}

function House({ label, onTouch, ...toy }: HouseToyProps & { label: string; onTouch(): void }) {
  return (
    <button type="button" className="nl-house" data-look={toy.look} aria-label={label} {...usePress(onTouch)}>
      <span><HouseToy {...toy} /></span>
    </button>
  );
}

/** The pavement. As a hint it tells how the street goes on: the step from house to house, and who lives further on. */
function Pavement({ count, step, before, after, isTelling }: { count: number; step: number; before: number; after: number; isTelling: boolean }) {
  const { n } = useLocale();
  return (
    <div className="nl-pavement">
      {isTelling && (
        <>
          {before > 0 && <b data-end="before">{n(before)}</b>}
          {Array.from({ length: count - 1 }, (_, i) => <i key={i} style={{ '--at': i + 1 } as CSSProperties}>+{n(step)}</i>)}
          <b data-end="after">{n(after)}</b>
        </>
      )}
    </div>
  );
}
