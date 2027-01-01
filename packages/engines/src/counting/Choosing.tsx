import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { FitText, heard, isKeyClick, Picture, PieceGrid, Tile, useChoices, useEnding, useStageSize, type Paint, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { clamp } from '../kit/pictures.ts';
import { FIVE, type Spot } from './arrange.ts';
import './counting.css';
import { tellingPace, thingAt, useFirstFocus, useNumberVoice, useSteps, WATCH_KEYS } from './counting.ts';
import type { CountingConfig, CountingRound } from './logic.ts';
import { layTable, lettersFor, planChoosing } from './room.ts';
import { S } from './strings.ts';
import { Dots, dotsShape, hop, MOST_DOTS, Name, nod, placeAt, Sum, Thing, Tray, useArrival } from './things.tsx';

const PAINTS: Record<string, readonly Paint[]> = { count: ['blue'], add: ['turquoise', 'coral'], subtract: ['purple'] };
/** Things that arrange themselves keep this share of their size. More than five in a group may shrink further, down to what is still easy to touch. */
const STAYS = { share: 0.75, size: 50 };
/** A click this soon after a finger belongs to it. Milliseconds. */
const SAME_TOUCH = 700;

/** How many things are there? For counting, adding and taking away. */
export function Choosing({ round, env, api }: Pick<StageProps<CountingConfig, CountingRound>, 'round' | 'env' | 'api'>) {
  const { t, n, spoken } = useLocale();
  const { mode, parts, answer, choices } = round;
  const { speed, reducedMotion: isCalm, reveal, dir } = env;
  const resource = env.resource(round.resourceId);
  const name = t(resource?.name) || t(S.thing);
  const leaving = mode === 'subtract' ? parts[1] : 0;
  const total = answer + leaving;
  /** How many things lie on every tray. */
  const groups = useMemo(() => (mode === 'add' ? parts : [total]), [mode, parts, total]);

  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const letters = lettersFor({ width, height }, env);
  const plan = useMemo(
    () =>
      planChoosing({
        width,
        height,
        scale: env.scale,
        dir,
        parts: groups,
        layout: round.layout,
        choices: choices.length,
        digits: mode === 'count' ? 0 : `${parts[0]}${parts[1]}`.length,
        hasAgain: mode === 'subtract',
        letters,
      }),
    [width, height, env.scale, dir, mode, parts, groups, round.layout, choices.length, letters],
  );
  const thrown = useMemo(() => plan && layTable(plan, { parts: groups, layouts: [round.layout], seed: round.seed, dir }), [plan, groups, round, dir]);

  /** Which things were counted, in this order. The ref is ahead of the screen, for fast fingers. */
  const [counted, setCounted] = useState<readonly number[]>([]);
  const latest = useRef(counted);
  const [showing, setShowing] = useState(0);
  const [seat, setSeat] = useState(0);
  const pressedAt = useRef(-Infinity);
  const { say, sayLast } = useNumberVoice(api, env.held);

  const inWords = () => (mode === 'count' ? String(answer) : spoken(mode === 'add' ? S.added : S.taken, { a: parts[0], b: parts[1], n: answer }));
  // The first hint helps to count, so nothing may point at the answer yet.
  // The picture is not reported: whoever miscounts apples does not have to revise apples.
  const choice = useChoices({ env: { ...env, hint: env.hint > 1 ? 2 : 0 }, api, ids: choices.map(String), answerId: String(answer), question: 'number', onRight: () => void heard(sayLast(inWords()), speed).then(() => setTold(true)) });
  const [isTold, setTold] = useState(false);
  useEnding(choice.isSolved, isTold, env, api);
  const isOver = choice.isSolved || reveal;
  const isActive = !env.paused && !isOver;

  useFirstFocus(stage, thrown !== null, answer > 0 ? '[data-thing="0"]' : '.count-shelf .z1-tile');
  useArrival(stage, thrown !== null, env, showing);
  const thingNow = (index: number | undefined) => stage.current?.querySelector(`[data-thing="${index}"]`);
  const jump = (index: number | undefined) => !isCalm && hop(thingNow(index), speed);

  /* ---------- What happens by itself ---------- */

  const left = useSteps({
    of: showing,
    count: leaving,
    every: isCalm ? 0 : clamp(2400 / leaving, 220, 480) / speed,
    delay: 1000 / speed,
    isWaiting: env.paused,
    onStep: () => api.sfx('step'),
  });
  const gone = isOver ? leaving : left;
  const hasSettled = gone === leaving;

  const isHelping = env.hint > 0 && !isOver;
  const lit = useSteps({
    of: isHelping,
    count: isHelping && hasSettled ? answer : 0,
    every: isCalm ? 0 : clamp(3200 / answer, 110, 300) / speed,
    delay: 700 / speed,
    isWaiting: env.paused,
    onStep: (step) => {
      api.sfx('count');
      jump(step - 1);
    },
  });
  // After the right answer a wave runs over all things. Those without a number get one.
  const cheered = useSteps({
    of: choice.isSolved,
    count: choice.isSolved ? answer : 0,
    every: isCalm ? 0 : clamp(900 / Math.max(1, answer), 35, 110) / speed,
    isWaiting: env.held,
    onStep: (step) => jump(order[step - 1]),
  });
  const told = useSteps({
    of: reveal,
    // Nothing is a number as well, and it is said once.
    count: reveal ? Math.max(1, answer) : 0,
    ...tellingPace(answer, speed),
    isWaiting: env.held,
    onStep: (step) => {
      if (answer > 0) api.sfx('count');
      say(Math.min(step, answer));
      jump(step - 1);
    },
  });

  const staying = Array.from({ length: answer }, (_, i) => i);
  const order = reveal ? staying : [...counted, ...staying.filter((i) => !counted.includes(i))];
  const shown = reveal ? told : Math.max(counted.length, cheered);
  const numberOf = (index: number) => {
    const at = order.indexOf(index);
    return at >= 0 && at < shown ? at + 1 : null;
  };

  const tellGone = useEffectEvent(() => api.announce(t(S.gone, { n: n(total), gone: n(leaving) })));
  useEffect(() => {
    if (leaving > 0 && hasSettled) tellGone();
  }, [leaving, hasSettled, showing]);

  const help = useEffectEvent(() => {
    if (isOver) return;
    const isCounted = answer > 0 && counted.length === answer;
    void api.say(spoken(isCounted ? S.last : answer === 0 && hasSettled ? S.nothing : S.countAll));
  });
  useEffect(() => {
    // With the second one the answer glows, and the companion has words for that.
    if (env.hint === 1) help();
  }, [env.hint]);

  const tellAnswer = useEffectEvent(() => api.announce(t(S.shown, { n: n(answer) })));
  useEffect(() => {
    if (reveal) tellAnswer();
  }, [reveal]);

  /* ---------- What children do ---------- */

  const touch = (index: number) => {
    if (!isActive) return;
    jump(index);
    // While some are leaving, nobody can know which ones to count.
    if (!hasSettled || index >= answer) return api.sfx('tap');
    const before = latest.current.indexOf(index);
    if (before >= 0) {
      api.sfx('tap');
      return say(before + 1);
    }
    latest.current = [...latest.current, index];
    setCounted(latest.current);
    const number = latest.current.length;
    api.sfx('count');
    say(number);
    api.announce(number === answer ? t(S.all, { n: n(number) }) : n(number));
  };
  const press = (event: PointerEvent) => {
    if (event.button !== 0 || (event.target as Element).closest('.count-shelf')) return;
    pressedAt.current = event.timeStamp;
    const index = thingAt(stage.current!, event);
    if (index !== null) touch(index);
  };
  /** A finger may stay for a while, and its click comes only when it leaves. */
  const lift = (event: PointerEvent) => void (pressedAt.current = event.timeStamp);
  /** Keys and screen readers click without a finger. */
  const click = (event: MouseEvent, index: number) => {
    if (isKeyClick(event) || event.timeStamp - pressedAt.current > SAME_TOUCH) touch(index);
  };
  const choose = (value: number, tile: HTMLElement) => {
    if (isActive && value !== answer && !isCalm) {
      const waiting = staying.filter((i) => !counted.includes(i));
      // Not this one. The things ask to be counted, or show once more how far the child came.
      (waiting.length > 0 ? waiting : counted.slice(-1)).forEach((index) => nod(thingNow(index), speed));
    }
    choice.choose(String(value), tile);
    // Not everybody can read the numbers on the tiles yet.
    if (isActive && value !== answer) say(value);
  };
  const watchAgain = () => {
    if (!isActive) return;
    latest.current = [];
    setCounted(latest.current);
    setShowing(showing + 1);
  };

  // Groups of five are easier to count, but not when things get tiny for them. What left its outline stays where it is.
  const grouped = useMemo(() => {
    if (!plan || !thrown || mode === 'subtract' || round.layout !== 'scattered' || !(isHelping || reveal)) return null;
    const table = layTable(plan, { parts: groups, layouts: ['rows', 'dice'], seed: round.seed, dir });
    const least = thrown.size * STAYS.share;
    return table.size >= (Math.max(...groups) > FIVE ? Math.min(least, STAYS.size) : least) ? table : null;
  }, [plan, thrown, groups, round, mode, dir, isHelping, reveal]);
  if (!plan || !thrown) return <div ref={stage} className="count-stage" />;

  const { trays, shelf } = plan;
  const now = grouped ?? thrown;
  const { size } = thrown;
  const zoom = size > 0 ? now.size / size : 1;
  const highest = Math.max(...choices);
  const hasDots = env.difficulty === 1 && highest <= MOST_DOTS;
  return (
    <div ref={stage} className="count-stage" style={{ '--z1-speed': speed } as CSSProperties} {...WATCH_KEYS} onPointerDown={press} onPointerUp={lift} onKeyDown={walkWithArrows}>
      {trays.map((room, tray) => (
        <Tray
          key={tray}
          room={room}
          paint={PAINTS[mode][tray]}
          label={total === 0 ? t(S.empty) : mode === 'add' ? t(S.group, { n: n(tray + 1) }) : t(S.table)}
          isLit={(isHelping || reveal) && answer === 0 && hasSettled}
          fields={now.trays[tray].fields}
        >
          {now.trays[tray].spots.map((spot, i) => {
            const index = tray * parts[0] + i;
            const number = numberOf(index);
            if (index >= total - gone)
              return <Gone key={`${index}-${showing}`} spot={spot} size={size} resource={resource} way={dir === 'rtl' ? -spot.x - size : room.shape.inside.width - spot.x + size} isCalm={isCalm || isOver} />;
            return (
              <Thing
                key={`${index}-${showing}`}
                index={index}
                resource={resource}
                spot={spot}
                size={size}
                zoom={zoom}
                number={number}
                // When everything is counted, the last number is the answer.
                isLit={isHelping && (number === null ? index < lit : number === answer)}
                label={number === null ? name : t(S.counted, { name, n: n(number) })}
                tabIndex={index === Math.min(seat, answer - 1) ? 0 : -1}
                onClick={(event) => click(event, index)}
                onFocus={() => setSeat(index)}
              />
            );
          })}
        </Tray>
      ))}
      {letters > 0 && (
        <Name trays={trays} letters={letters}>
          {name}
        </Name>
      )}
      {plan.plus && (
        <span className="z1-paint count-plus" data-paint="yellow" style={placeAt(plan.plus)} aria-hidden>
          <i />
          <i />
        </span>
      )}
      <div
        className="z1-stage-tray count-shelf"
        role="group"
        aria-label={t(S.numbers)}
        style={{ ...placeAt(shelf), gap: shelf.gap }}
        data-beside={shelf.isSumBeside || undefined}
        data-ready={(isActive && answer > 0 && counted.length === answer) || undefined}
      >
        {mode !== 'count' && (
          <span className="count-line" style={{ gap: shelf.tiles.gap }}>
            <Sum sign={mode === 'add' ? '+' : '−'} parts={[parts[0], parts[1]]} answer={isOver ? answer : null} em={shelf.em} onPress={() => isActive && void api.say(spoken(mode === 'add' ? S.plus : S.minus, { a: parts[0], b: parts[1] }))} />
            {leaving > 0 && <RoundButton icon="repeat" label={t(S.again)} color="white" className="count-again" style={{ '--cap': `${shelf.again}px` } as CSSProperties} disabled={!isActive || !hasSettled} onClick={watchAgain} />}
          </span>
        )}
        <PieceGrid grid={shelf.tiles} style={{ direction: 'ltr' }}>
          {choices.map((value) => (
            <Tile key={value} className={hasDots ? 'z1-tile-number count-number' : 'z1-tile-number'} state={choice.stateOf(String(value))} onPress={(tile) => choose(value, tile)}>
              <FitText>{n(value)}</FitText>
              {/* All numbers stand on one line, however many rows of dots they have. */}
              {hasDots && <Dots count={value} minRows={dotsShape(highest, 1).rows} />}
            </Tile>
          ))}
        </PieceGrid>
      </div>
    </div>
  );
}

interface GoneProps {
  spot: Spot;
  size: number;
  resource: Parameters<typeof Picture>[0]['resource'];
  /** How far it is to the edge of the tray, to the left when negative. */
  way: number;
  isCalm: boolean;
}

/** It hopped away and left its outline, so that one can see how many there were. */
function Gone({ spot, size, resource, way, isCalm }: GoneProps) {
  const style = { width: size, height: size, transform: `translate(${spot.x - size / 2}px, ${spot.y - size / 2}px)`, '--way': `${way}px`, '--size': `${size}px` } as CSSProperties;
  return (
    <>
      <span className="count-outline" style={style}>
        <Picture resource={resource} silhouette alt="" style={{ rotate: `${spot.tilt}deg` }} />
      </span>
      {!isCalm && (
        <span className="count-leaving" style={style} aria-hidden>
          <span>
            <Picture resource={resource} still alt="" />
          </span>
        </span>
      )}
    </>
  );
}
