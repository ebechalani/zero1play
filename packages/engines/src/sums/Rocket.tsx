import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { NumberPad, NumberTile, PadStage, useMarks, useEnding, useGameLoop, usePress, STEP, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { bestFlight, bestKey, keepFlight, type Flight } from './best.ts';
import { helpFor } from './help.ts';
import { HelpPicture } from './HelpPicture.tsx';
import type { RocketRound, SumsConfig } from './logic.ts';
import { Meter } from './Meter.tsx';
import { RocketToy } from './RocketToy.tsx';
import { FLOORS, Sky } from './Sky.tsx';
import { S } from './strings.ts';
import './sums.css';
import './rocket.css';
import { Slot, SumPlate, widthOf } from './SumPlate.tsx';
import { SIGN } from './sums.ts';
import { useTyping } from './useTyping.ts';

/** Milliseconds: to see that it was right, and to enjoy the place where the rocket has landed. */
const LOOK = 650;
const LANDING = 2300;
/** After so many wrong answers to one sum help comes by itself. */
const PATIENCE = 2;
const PAINTS = ['coral', 'yellow', 'turquoise'] as const;

/** Ten sums lift a rocket from the meadow to a planet. */
export function Rocket({ config, round, env, api }: StageProps<SumsConfig, RocketRound>) {
  const { t, n, lang, spoken } = useLocale();
  const { sums, answer: way, goal } = round;
  /** The sum that is asked, and how many are solved. While a right answer is looked at, both are the same. */
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(0);
  const [cough, setCough] = useState(0);
  const [slips, setSlips] = useState(0);
  /** Hints that belong to sums before this one. */
  const [spent, setSpent] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const marks = useMarks(env.speed);
  const sum = sums[index];
  const isLast = index === sums.length - 1;
  const isSolved = done > index;
  const hasLanded = done === sums.length;
  const isAsking = !isSolved && !env.paused && !env.reveal;
  const help = Math.max(env.hint - spent, slips >= PATIENCE ? slips - PATIENCE + 1 : 0);

  /** Seconds that this flight took so far, and when each stage was reached. */
  const time = useRef(0);
  const splits = useRef<number[]>([]);
  const key = bestKey(config, env.difficulty);
  const [best] = useState<Flight | null>(() => (config.best ? bestFlight(key) : null));
  const [pale, setPale] = useState(0);
  useGameLoop({
    runs: config.best && !env.paused && !env.reveal && !hasLanded,
    step: () => void (time.current += STEP),
    draw: () => {
      const reached = best && !env.reducedMotion ? best.filter((second) => second <= time.current).length : pale;
      if (reached !== pale) setPale(reached);
    },
  });

  useEnding(hasLanded, isHeard, env, api);
  useEffect(() => {
    if (!isSolved || env.paused) return;
    const timer = setTimeout(
      () => {
        if (isLast) return setHeard(true);
        setIndex(index + 1);
        setSlips(0);
        setSpent(env.hint);
      },
      (isLast ? LANDING : LOOK) / env.speed,
    );
    return () => clearTimeout(timer);
  }, [isSolved, isLast, index, env.hint, env.paused, env.speed]);

  const words = (of: typeof sum) => t(S[of.sign], { a: n(of.a), b: n(of.b) });
  useEffect(() => {
    api.announce(words(sum));
  }, [index]);

  const plate = useRef<HTMLDivElement>(null);
  const give = (value: number, balloon?: HTMLElement) => {
    if (!isAsking) return;
    const correct = value === sum.answer;
    api.attempt({ question: `sum-${index}`, correct });
    if (!correct) {
      setSlips(slips + 1);
      setCough(cough + 1);
      api.sfx('bump');
      marks.flash(String(value), 'retry');
      return;
    }
    api.sfx('whoosh');
    api.sparkle(balloon ?? plate.current);
    setDone(done + 1);
    splits.current.push(time.current);
    if (isLast) {
      api.mascot('celebrating', 2500);
      api.announce(t(S.landed));
      if (config.best) keepFlight(key, splits.current);
    }
  };
  const typing = useTyping({ lang, speed: env.speed, answer: isAsking ? sum.answer : null, onNumber: give });

  const shown = isSolved || env.reveal ? sum.answer : null;
  // The second hint leaves two answers, the third one tells.
  const decoy = sum.choices.find((value) => value !== sum.answer)!;
  const isLeft = (value: number) => help < 2 || value === sum.answer || value === decoy;
  const isGlowing = (value: number) => !isSolved && help >= 3 && value === sum.answer;
  const height = (done / sums.length) * FLOORS;

  const sky = (
    <div className="sm-sky" data-way={way} data-help={hasLanded || help < 1 ? undefined : Math.min(2, help)} data-still={env.reducedMotion || undefined} dir="ltr">
      <Sky height={height} goal={goal} />
      <span className="sm-pilot">
        <RocketToy
          friend={env.friend}
          expression={hasLanded ? 'celebrating' : isSolved ? 'happy' : sum.choices.some((value) => marks.of(String(value)) === 'retry') || typing.refused !== null ? 'surprised' : 'idle'}
          state={hasLanded ? 'landed' : done > 0 ? 'flying' : 'ready'}
          boost={done}
          cough={cough}
          isStill={env.reducedMotion}
        />
        {hasLanded && <Flag />}
      </span>
      <Meter all={sums.length} done={done} pale={best && !env.reducedMotion ? pale : null} goal={goal} label={t(S.height, { n: n(done), all: n(sums.length) })} />
      <div className="sm-board" ref={plate}>
        {hasLanded && config.best ? (
          <Times now={time.current} before={best} />
        ) : (
          <SumPlate id={index} ems={widthOf([sum.a, sum.b, sum.answer], 2)} label={`${words(sum)}. ${t(S.hear)}`} onHear={() => void api.say(spoken(S[sum.sign], { a: sum.a, b: sum.b }))}>
            <b>{n(sum.a)}</b> <i>{SIGN[sum.sign]}</i> <b>{n(sum.b)}</b> <i>=</i>
            <Slot value={shown} typed={typing.typed} refused={typing.refused} />
          </SumPlate>
        )}
        {help > 0 && !hasLanded && <HelpPicture key={index} help={helpFor(sum)} takes={sum.sign === 'minus'} isKnown={isSolved} />}
        {way === 'pad' && help > 1 && !isSolved && (
          <span className="sm-two">
            {sum.choices.filter(isLeft).map((value) => (
              <NumberTile key={value} value={value} state={isGlowing(value) ? 'hint' : marks.of(String(value))} paint="yellow" onPress={() => give(value)} />
            ))}
          </span>
        )}
      </div>
      {way === 'balloons' && !hasLanded && (
        <div className="sm-balloons" role="group" aria-label={t(S.numbers)}>
          {sum.choices.map((value, i) => (
            <Balloon
              key={i}
              id={index}
              place={i}
              value={value}
              state={isSolved || env.reveal ? (value === sum.answer ? 'right' : 'away') : !isLeft(value) ? 'away' : isGlowing(value) ? 'glow' : marks.of(String(value)) === 'retry' ? 'no' : 'here'}
              onPress={(balloon) => give(value, balloon)}
            />
          ))}
        </div>
      )}
    </div>
  );
  if (way === 'balloons') return sky;
  return (
    <PadStage kind="numbers" pad={<NumberPad paused={!isAsking} glow={help >= 4 ? String(sum.answer)[typing.typed.length] : undefined} onKey={typing.press} onDelete={typing.erase} onEnter={typing.enter} />}>
      {sky}
    </PadStage>
  );
}

const Flag = () => (
  <svg viewBox="0 0 60 90" aria-hidden className="sm-flag">
    <path d="M12 88V8" stroke="#e3eafb" strokeWidth="6" strokeLinecap="round" />
    <path d="M15 10c14-8 24 6 40-2v32c-16 8-26-6-40 2Z" fill="#8b5cf6" />
    <circle cx="35" cy="24" r="7" fill="none" stroke="#fff" strokeWidth="4.5" />
    <circle cx="12" cy="7" r="6" fill="#fbbf24" />
  </svg>
);

interface BalloonProps {
  /** The number of the sum: with every new one the balloon comes up again. */
  id: number;
  place: number;
  value: number;
  state: 'here' | 'glow' | 'no' | 'right' | 'away';
  onPress(balloon: HTMLElement): void;
}
/** The button stays where it is, and only the toy in it moves. So the focus is never lost. */
function Balloon({ id, place, value, state, onPress }: BalloonProps) {
  const { n } = useLocale();
  const isOff = state === 'right' || state === 'away';
  const press = usePress<HTMLButtonElement>((balloon) => !isOff && onPress(balloon));
  return (
    <button type="button" className="z1-paint sm-balloon" data-paint={PAINTS[place]} data-state={state} aria-disabled={isOff || undefined} style={{ '--place': place } as CSSProperties} {...press}>
      <span key={id} className="sm-balloon-in">
        <span className="sm-balloon-toy">
          <i />
          <b>{n(value)}</b>
        </span>
      </span>
    </button>
  );
}

/** How long this flight took, and the best one before it. */
function Times({ now, before }: { now: number; before: Flight | null }) {
  const { t, n } = useLocale();
  const seconds = (value: number) => t(S.seconds, { n: n(Math.max(1, Math.round(value))) });
  return (
    <dl className="sm-times">
      <div>
        <dt>{t(S.thisTime)}</dt>
        <dd>{seconds(now)}</dd>
      </div>
      {before && (
        <div data-pale>
          <dt>{t(S.bestTime)}</dt>
          <dd>{seconds(before.at(-1)!)}</dd>
        </div>
      )}
    </dl>
  );
}
