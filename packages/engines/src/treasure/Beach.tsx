import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Caption, heard, useEnding, useLater, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { pluralForm, useLocale } from '@zero1/i18n';
import { useSaidAnswer } from '../where/answers.ts';
import { bestStone, fadedHalf, fewFor, possibleWorlds, readingOf } from './explore.ts';
import { middleOf, neighboursOf, roomOf, stoneBeside, stonesOf, TIP } from './hex.ts';
import { beachRoom, coldest as coldestOf } from './layout.ts';
import type { BeachRound, TreasureConfig } from './logic.ts';
import { Loot } from './Loot.tsx';
import { Stone, StoneShapes, type StoneProps } from './Stone.tsx';
import { CLEVER, ONLY, S, STEPS, TURNED } from './strings.ts';
import { Thermometer } from './Thermometer.tsx';
import { colourOf, pitchOf } from './warmth.ts';

/** Turning a stone over takes so long. */
const TURNING = 300;

export function Beach({ round, env, api }: StageProps<TreasureConfig, BeachRound>) {
  const { t, tn, n, listOf, spoken, lang } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const { cols, treasures, tells, clever } = round;
  const places = treasures.map(({ stone }) => stone);
  const coldest = coldestOf(round);

  const [turned, setTurned] = useState<readonly number[]>([]);
  const [focus, setFocus] = useState(round.first);
  const [isTold, setTold] = useState(false);
  const isFound = places.every((place) => turned.includes(place));
  const isOver = isFound || env.reveal;
  /** The stones lead to these. */
  const hidden = places.filter((place) => !turned.includes(place));
  const goals = hidden.length > 0 ? hidden : places;
  const stepsOf = (stone: number) => (places.includes(stone) && (turned.includes(stone) || env.reveal) ? 0 : turned.includes(stone) ? readingOf(stone, goals, cols) : null);
  useEnding(isFound, isTold, env, api);

  const { later, wait } = useLater(env.held);
  /** How many treasures were found until now, also for whoever waits for a voice. */
  const found = useRef(0);

  /* ---------- Hints ---------- */

  const [best, setBest] = useState(-1);
  const [faded, setFaded] = useState<readonly number[]>([]);
  const help = useEffectEvent((hint: number) => {
    if (isOver) return;
    const stone = bestStone(round, possibleWorlds(round, turned, hidden));
    setBest(stone);
    if (hint > 1) setFaded(fadedHalf(round, turned, hidden).filter((other) => other !== stone));
    api.announce(t(S.lookHere, { name: nameOf(stone) }));
  });
  useEffect(() => {
    if (env.hint > 0) help(env.hint);
  }, [env.hint]);

  /* ---------- Turning ---------- */

  const nameOf = (stone: number) => t(S.stone, { n: n((stone % cols) + 1), row: n(Math.floor(stone / cols) + 1) });
  const itemAt = (stone: number) => env.resource(treasures.find((treasure) => treasure.stone === stone)?.item ?? '');
  const sayFound = async (stone: number) => {
    const item = itemAt(stone);
    await (item ? api.sayResource(item) : api.say(S.coin));
  };

  const names = hidden.map((stone) => spoken(itemAt(stone)?.name ?? S.coin));
  useSaidAnswer(names.length > 0 ? spoken(S.hereIs, { name: listOf(names) }) : '', env, api);

  const turn = (stone: number, button: HTMLElement) => {
    setFocus(stone);
    if (isOver || env.paused) return;
    if (turned.includes(stone)) {
      api.sfx('tap');
      return;
    }
    const now = [...turned, stone];
    const isTreasure = hidden.includes(stone);
    const left = hidden.filter((place) => place !== stone);
    setTurned(now);
    // What was the best stone before is not worth a glow any more.
    setBest(-1);
    api.sfx('flip');

    const few = fewFor(clever);
    if (!isTreasure) {
      const steps = readingOf(stone, hidden, cols);
      const last = turned.findLast((other) => !places.includes(other));
      const before = last === undefined ? null : readingOf(last, hidden, cols);
      api.note(pitchOf(steps, coldest), { instrument: 'marimba' });
      const feeling = before === null ? null : steps < before ? S.warmer : steps > before ? S.colder : S.asWarm;
      api.announce(`${tn(STEPS, steps)}. ${t(feeling)}`);
      if (feeling && env.difficulty === 1) void api.say(feeling);
      // Quietly: this stone was no mistake, and in the end kind words tell how few are enough.
      if (now.length === few + 1) api.attempt({ question: 'few', correct: false, quiet: true });
      return;
    }
    const item = itemAt(stone);
    // One sound, when the stone has turned and the treasure can be seen.
    api.attempt({ question: `treasure-${places.indexOf(stone)}`, correct: true, resourceId: item?.id, quiet: true });
    later(() => {
      api.sfx('collect');
      api.mascot('happy');
      if (!env.reducedMotion) api.sparkle(button);
    }, (TURNING * 1.2) / env.speed);
    const count = ++found.current;
    api.announce(t(S.found, { name: t(item?.name ?? S.coin) }));
    if (left.length > 0) {
      // A quick child has found the other one before this is said.
      void sayFound(stone).then(() => wait(0)).then(() => {
        if (count === found.current) void api.say(S.second);
      });
      return;
    }
    if (now.length <= few) api.attempt({ question: 'few', correct: true, quiet: true });
    const ending = async () => {
      await heard(sayFound(stone), env.speed);
      // The youngest have heard what they found, and that is enough.
      if (env.difficulty > 1) {
        await wait(0);
        const [phrase, count] = lastWords(now.length);
        // On its own, because nobody waits longer than five seconds for both together.
        await heard(api.say(spoken(pluralForm(phrase, count, lang), { count: n(count) })), env.speed);
      }
      setTold(true);
    };
    void ending();
  };
  /** Whoever is nearly as quick as the clever explorer hears of the own stones, everybody else of the explorer's. */
  const lastWords = (count: number) => (count <= clever + 1 ? ([ONLY, count] as const) : ([CLEVER, clever] as const));

  /* ---------- What calls ---------- */

  const last = turned.at(-1);
  const warmerThan = (stone: number) => neighboursOf(stone, round).filter((other) => !turned.includes(other) && readingOf(other, goals, cols) < readingOf(stone, goals, cols));
  const glimmering = (): number[] => {
    if (tells !== 'glimmer' || last === undefined || isOver) return [];
    const next = warmerThan(last);
    if (next.length > 0) return next;
    // Everything around it is turned already, so the warmest stone shows the way.
    const warmest = [...turned].sort((a, b) => readingOf(a, goals, cols) - readingOf(b, goals, cols))[0];
    return warmerThan(warmest);
  };
  const glimmer = glimmering();
  const callOf = (stone: number): StoneProps['call'] => {
    if (isOver) return undefined;
    if (stone === best) return 'best';
    if (glimmer.includes(stone)) return 'glimmer';
    return turned.length === 0 && best < 0 && env.difficulty < 3 && stone === round.first ? 'invite' : undefined;
  };

  if (size.width === 0) return <div ref={stage} className="trs-stage" />;
  const { unit, isWide, panel, turned: stands, shore } = beachRoom(size, round, env.scale);
  const room = roomOf(round, stands);
  const hasColours = tells !== 'numbers';
  const lastSteps = last === undefined ? null : stepsOf(last);
  const [w, h] = stands ? [TIP, 1] : [1, TIP];
  const walk = (event: KeyboardEvent<HTMLElement>) => {
    const { stone } = (event.target as HTMLElement).dataset;
    const next = stone === undefined ? null : stoneBeside(Number(stone), event.key, round, stands);
    if (next === null || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    setFocus(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-stone="${next}"]`)?.focus({ preventScroll: true });
  };
  // The last words stand where they hide no treasure.
  const isLow = places.every((place) => middleOf(place, round, stands).y < room.height * 0.62);

  return (
    <div ref={stage} className="trs-stage" data-wide={isWide || undefined} style={{ '--u': `${unit}px`, '--panel': `${panel}px` } as CSSProperties}>
      <StoneShapes turned={stands} />
      <div className="trs-beach" dir="ltr" style={{ width: (room.width + 2 * shore) * unit, height: (room.height + 2 * shore) * unit }} onKeyDown={walk}>
        <span className="trs-sand" />
        {stonesOf(round).map((stone) => {
          const { x, y } = middleOf(stone, round, stands);
          const steps = stepsOf(stone);
          return (
            <Stone
              key={stone}
              stone={stone}
              turned={stands}
              steps={steps}
              written={n(steps ?? 0)}
              hasPrints={tells === 'glimmer'}
              colour={steps === 0 ? '#FFC02B' : hasColours ? colourOf(steps ?? coldest, coldest) : '#A78BDA'}
              resource={itemAt(stone)}
              call={callOf(stone)}
              isFaded={faded.includes(stone) && steps === null && !isOver}
              isFocus={stone === focus}
              label={listOf([nameOf(stone), ...(steps === null ? [] : [steps === 0 ? t(itemAt(stone)?.name ?? S.coin) : tn(STEPS, steps)])])}
              style={{ left: (x + shore - w / 2) * unit, top: (y + shore - h / 2) * unit, width: w * unit, height: h * unit }}
              onPress={turn}
            />
          );
        })}
        {isFound && env.difficulty > 1 && <Caption size="lg" className={isLow ? 'trs-words trs-words-low' : 'trs-words'}><bdi>{tn(...lastWords(turned.length))}</bdi></Caption>}
      </div>
      <div className="trs-panel trs-warm-panel" data-upright={isWide || undefined}>
        <span className="trs-wanted">
          {treasures.map(({ stone, item }) => <span key={stone} data-found={stepsOf(stone) === 0 || undefined}><Loot resource={env.resource(item ?? '')} /></span>)}
        </span>
        <Thermometer steps={lastSteps} coldest={coldest} isUpright={isWide} hasColours={hasColours} label={lastSteps ? tn(STEPS, lastSteps) : t(S.thermometer)} />
        {tells !== 'glimmer' && (
          <span className="trs-count" role="img" aria-label={tn(TURNED, turned.length)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3h7a3 3 0 0 1 2.6 1.5l3.4 6a3 3 0 0 1 0 3l-3.4 6a3 3 0 0 1-2.6 1.5h-7a3 3 0 0 1-2.6-1.5l-3.4-6a3 3 0 0 1 0-3l3.4-6A3 3 0 0 1 8.5 3Z" /></svg>
            {n(turned.length)}
          </span>
        )}
      </div>
    </div>
  );
}
