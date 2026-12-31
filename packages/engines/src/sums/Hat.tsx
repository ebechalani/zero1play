import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react';
import { Picture, useEnding, usePress, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { Choices } from './Choices.tsx';
import { inHat, type HatRound } from './hat.ts';
import { HatBefore, HatBehind, Star } from './HatToy.tsx';
import type { SumsConfig } from './logic.ts';
import { S } from './strings.ts';
import './sums.css';
import './hat.css';
import { Slot, SumPlate } from './SumPlate.tsx';
import { TUNE } from './TenFriends.tsx';

/** Milliseconds: from one thing to the next, between two groups, and from one number to the next while everybody counts. */
const BEAT = 620;
const PAUSE = 1000;
const COUNT = 430;

/** Things go into the hat and come out of it. How many are there now? */
export function Hat({ round, env, api }: StageProps<SumsConfig, HatRound>) {
  const { t, n, listOf, spoken } = useLocale();
  const { kinds, steps, asks } = round;
  /** Everything that flies, one after the other. */
  const flights = steps.flatMap(({ kind, count }, step) => Array.from({ length: Math.abs(count) }, () => ({ kind, step, goesIn: count > 0 })));
  const [at, setAt] = useState(env.reducedMotion ? flights.length : -1);
  const [run, setRun] = useState(0);
  const [asked, setAsked] = useState(0);
  const [counted, setCounted] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const [pokes, setPokes] = useState(0);
  const isFound = asked === asks.length;
  const isShown = isFound || env.reveal;
  const isOver = at >= flights.length;
  useEnding(isFound, isHeard, env, api);

  /* ---------- What happens ---------- */

  const fly = useEffectEvent(() => {
    const next = at + 1;
    setAt(next);
    if (next < flights.length) api.sfx(flights[next].goesIn ? 'drop' : 'whoosh');
  });
  const startsGroup = at + 1 >= flights.length || at < 0 || flights[at + 1].step !== flights[at].step;
  useEffect(() => {
    if (isOver || env.paused || env.reveal) return;
    const timer = setTimeout(fly, (startsGroup ? PAUSE : BEAT) / env.speed);
    return () => clearTimeout(timer);
  }, [at, isOver, startsGroup, env.paused, env.reveal, env.speed]);
  const again = () => {
    if (env.paused || isShown) return;
    setAt(-1);
    setRun(run + 1);
  };

  /* ---------- The question ---------- */

  const ask = asks[Math.min(asked, asks.length - 1)];
  const choose = (value: number, tile: HTMLElement | null) => {
    const correct = value === ask.answer;
    api.attempt({ question: `hat-${asked + 1}`, correct });
    if (!correct) return;
    api.sparkle(tile);
    setAsked(asked + 1);
  };

  /* ---------- Everybody counts ---------- */

  const row = ([0, 1] as const).flatMap((kind) => Array.from({ length: inHat(steps, kind) }, (_, i) => ({ kind, i })));
  // What nobody asked about gets no numbers. Two colours that were asked one by one are counted one by one.
  const isTogether = asks.some(({ of }) => of === 'all');
  const numbers = row.map(({ kind, i }, place) => (isTogether ? place + 1 : asks.some(({ of }) => of === kind) ? i + 1 : null));
  const total = numbers.filter((number) => number !== null).length;
  const countOne = useEffectEvent(() => {
    if (counted < total) {
      const number = numbers.filter((each) => each !== null)[counted];
      api.note(TUNE[(number - 1) % TUNE.length], { instrument: 'marimba', seconds: 0.4 });
      setCounted(counted + 1);
    } else setHeard(true);
  });
  useEffect(() => {
    if (!isFound || isHeard || env.paused) return;
    const timer = setTimeout(countOne, (counted === 0 ? PAUSE : counted < total ? COUNT : 1400) / env.speed);
    return () => clearTimeout(timer);
  }, [isFound, isHeard, counted, total, env.paused, env.speed]);
  /** So many things have their number. */
  const known = env.reveal ? total : counted;

  const poke = usePress<HTMLButtonElement>(() => {
    setPokes(pokes + 1);
    api.sfx('bump');
  });
  const thingOf = (kind: 0 | 1) => {
    const id = kinds[kind] ?? null;
    return id === null ? <Star isBlue={kind === 1} /> : <Picture resource={env.resource(id)} still alt="" />;
  };
  const nameOf = (kind: 0 | 1) => t(env.resource(kinds[kind] ?? '')?.name) || t(kind === 0 ? S.yellowStar : S.blueStar);
  const story = listOf(steps.map(({ kind, count }) => `${t(count > 0 ? S.goIn : S.goOut, { n: n(Math.abs(count)) })} (${nameOf(kind)})`));
  useEffect(() => {
    if (isOver && !isShown) api.announce(story);
  }, [isOver, asked]);

  const showsStory = !isShown && (env.hint > 0 || env.reducedMotion);
  /** Of two kinds, the voice names the one that is asked for. */
  const hear = () => void api.say(ask.of === 'all' ? spoken(S.inside) : `${spoken(env.resource(kinds[ask.of] ?? '')?.name ?? (ask.of === 0 ? S.yellowStar : S.blueStar))}. ${spoken(S.inside)}`);
  const askedKinds = ask.of === 'all' ? kinds.map((_, kind) => kind as 0 | 1) : [ask.of];
  let withNumber = 0;
  return (
    <div className="sm-hat" data-still={env.reducedMotion || undefined} data-shown={isShown || undefined}>
      <div className="sm-hat-scene" dir="ltr">
        <div className="sm-hat-place">
          <button type="button" className="sm-hat-toy" aria-label={`${t(S.hat)}. ${isOver ? story : ''}`} {...poke}>
            <span key={pokes} className="sm-hat-hop" data-hops={pokes > 0 || undefined}>
              <HatBehind />
              {!isShown &&
                flights.map(({ kind, goesIn }, i) =>
                  // Only what is in the air right now.
                  i <= at && i > at - 3 ? (
                    <span key={`${run}-${i}`} className="sm-flyer" data-way={goesIn ? 'in' : 'out'} data-side={i % 2 ? 'right' : 'left'}>
                      <span>{thingOf(kind)}</span>
                    </span>
                  ) : null,
                )}
              <HatBefore />
            </span>
          </button>
        </div>
        {showsStory && isOver && (
          <div className="sm-story" aria-hidden>
            {steps.map(({ kind, count }, i) => (
              <span key={i} data-way={count > 0 ? 'in' : 'out'}>
                <b>{count > 0 ? '+' : '−'}</b>
                {Array.from({ length: Math.abs(count) }, (_, k) => <i key={k}>{thingOf(kind)}</i>)}
              </span>
            ))}
          </div>
        )}
        {isOver && !isShown && !env.reducedMotion && <RoundButton icon="restart" color="white" className="sm-again" label={t(S.again)} onClick={again} />}
      </div>
      {isShown ? (
        <div className="sm-lineup" dir="ltr" style={{ '--count': Math.max(1, row.length) } as CSSProperties}>
          {row.map(({ kind }, i) => {
            const number = numbers[i];
            if (number !== null) withNumber++;
            const isLit = number !== null && withNumber <= known;
            return (
              <span key={i} className="sm-found" data-lit={isLit || undefined} data-dim={number === null || undefined} style={{ '--at': i } as CSSProperties}>
                <span>{thingOf(kind)}</span>
                <b>{isLit && n(number)}</b>
              </span>
            );
          })}
        </div>
      ) : (
        <div className="sm-ask" data-waits={!isOver || undefined}>
          {isOver && (
            <>
              <SumPlate id={asked} ems={3.4 + askedKinds.length * 1.4} label={`${t(S.inside)} (${askedKinds.map(nameOf).join(' + ')})`} onHear={hear}>
                {askedKinds.map((kind) => <span key={kind} className="sm-asked">{thingOf(kind)}</span>)}
                <i>=</i>
                <Slot />
              </SumPlate>
              <Choices key={asked} env={env} values={ask.choices} answer={ask.answer} isFound={false} onChoose={choose} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
