import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, heard, Picture, useEnding, usePress, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx, RoundButton } from '@zero1/ui';
import { clamp } from '../kit/pictures.ts';
import { arrange, FIVE, type Spot } from './arrange.ts';
import { BasketArt } from './Basket.tsx';
import './counting.css';
import { tellingPace, useFirstFocus, useNumberVoice, useSteps, WATCH_KEYS } from './counting.ts';
import type { CountingConfig, CountingRound } from './logic.ts';
import { basketShape, BUTTON_BELOW, lettersFor, planCollecting, roomFor, type BasketShape } from './room.ts';
import { S } from './strings.ts';
import { Body, Dots, dotsShape, hop, MOST_DOTS, Name, placeAt, Tray, useArrival } from './things.tsx';

const BASKET = 'basket';
const TABLE = 'table';
/** Milliseconds without a change until the button asks for a touch. */
const REST = 5000;
/** Smaller things than this have no room for a number each. */
const ROOM_FOR_NUMBER = 38;

/** "Put 5 into the basket." The child decides when it is enough. */
export function Collecting({ round, env, api }: Pick<StageProps<CountingConfig, CountingRound>, 'round' | 'env' | 'api'>) {
  const { t, n, spoken } = useLocale();
  const { answer, supply, seed } = round;
  const { speed, reducedMotion: isCalm, reveal, dir } = env;
  const resource = env.resource(round.resourceId);
  const name = t(resource?.name) || t(S.thing);

  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const letters = lettersFor({ width, height }, env);
  const plan = useMemo(
    () => planCollecting({ width, height, scale: env.scale, dir, answer, supply, letters }),
    [width, height, env.scale, dir, answer, supply, letters],
  );
  const table = useMemo(
    () => plan && arrange({ count: supply, room: plan.table.shape.inside, layout: 'scattered', seed, max: plan.maxThing, dir }),
    [plan, supply, seed, dir],
  );

  useArrival(stage, table !== null, env);

  /** Ids of the things in the basket, in the order in which they came. The ref is ahead of the screen, for fast fingers. */
  const [collected, setCollected] = useState<readonly string[]>([]);
  const latest = useRef(collected);
  /** What was in it when the child asked last. Whoever asks twice gave only one answer. */
  const checked = useRef<readonly string[] | null>(null);
  const [isSolved, setSolved] = useState(false);
  /** Grows with every number that was not the right one. */
  const [misses, setMisses] = useState(0);
  const { say, sayLast } = useNumberVoice(api, env.held);
  const [isTold, setTold] = useState(false);
  useEnding(isSolved, isTold, env, api);
  const isActive = !env.paused && !reveal && !isSolved;
  useFirstFocus(stage, table !== null, `[data-target="${TABLE}"] [data-piece]`);

  const ids = Array.from({ length: supply }, (_, i) => String(i));
  const inside = reveal ? [...collected, ...ids.filter((id) => !collected.includes(id))].slice(0, answer) : collected;

  const sayGoal = () => void api.say(spoken(S.goal, { n: answer }));
  const sign = usePress(() => isActive && sayGoal());
  /* The friend names the number. A teacher who wrote one sentence for all rounds could not. */
  const begin = useEffectEvent(() => env.ownWords && sayGoal());
  useEffect(() => {
    const timer = setTimeout(begin);
    return () => clearTimeout(timer);
  }, []);

  const tellAnswer = useEffectEvent(() => api.announce(t(S.shown, { n: n(answer) })));
  useEffect(() => {
    if (reveal) tellAnswer();
  }, [reveal]);

  /** What was in the basket when the child began to rest. Whoever cannot read may not know what comes next, so the button asks for a touch, whether the number is right or not. */
  const [rested, setRested] = useState<readonly string[] | null>(null);
  useEffect(() => {
    // This number was looked at already.
    if (!isActive || collected.length === 0 || checked.current === collected) return;
    const timer = setTimeout(() => setRested(collected), REST / speed);
    return () => clearTimeout(timer);
  }, [isActive, collected, misses, speed]);

  /* ---------- What children do ---------- */

  const collect = (next: readonly string[]) => {
    latest.current = next;
    setCollected(next);
    say(next.length);
    api.announce(t(S.inside, { n: n(next.length) }));
  };
  const drop = ({ pieceId, targetId }: Pick<Drop, 'pieceId' | 'targetId'>) => {
    const others = latest.current.filter((id) => id !== pieceId);
    // It was only lifted a little and put back.
    if (targetId === BASKET && others.length < latest.current.length) return;
    collect(targetId === BASKET ? [...others, pieceId] : others);
  };
  const check = () => {
    if (!isActive) return;
    const count = latest.current.length;
    const isNew = checked.current !== latest.current;
    checked.current = latest.current;
    // The picture is not reported: whoever miscounts apples does not have to revise apples.
    if (isNew) api.attempt({ question: 'number', correct: count === answer });
    if (count !== answer) {
      setMisses(misses + 1);
      setRested(null);
      void api.say(spoken(S.different, { n: count, goal: answer }));
      return api.announce(t(S.different, { n: n(count), goal: n(answer) }));
    }
    setSolved(true);
    api.sparkle(stage.current!.querySelector('.count-basket'));
    void heard(sayLast(String(answer)), speed).then(() => setTold(true));
  };

  const help = useEffectEvent(() => {
    if (!isActive) return;
    const { length } = latest.current;
    void api.say(spoken(length === 0 ? S.goal : length === answer ? S.enough : S.different, { n: length || answer, goal: answer }));
  });
  useEffect(() => {
    // With the second one things glow, and the companion has words for that.
    if (env.hint === 1) help();
  }, [env.hint]);

  /* ---------- Numbers on the things in the basket ---------- */

  const thingNow = (id: string) => stage.current?.querySelector(`[data-piece="${id}"]`);
  const counted = useSteps({
    of: reveal,
    count: reveal || isSolved ? answer : 0,
    ...(reveal ? tellingPace(answer, speed) : { delay: 0, every: isCalm ? 0 : clamp(800 / answer, 40, 130) / speed }),
    isWaiting: env.held,
    onStep: (step) => {
      if (!isCalm) hop(thingNow(inside[step - 1]), speed);
      if (!reveal) return;
      api.sfx('count');
      say(step);
    },
  });

  if (!plan || !table) return <div ref={stage} className="count-stage" />;

  const shape = basketShape(plan.basket);
  const places = arrange({ count: roomFor(Math.max(answer, inside.length)), room: shape.inside, layout: 'rows', seed, max: plan.maxThing, dir });
  // The first hint shows as many places as things are wanted. The second one shows what to do.
  const hasPlaces = env.hint > 0 && !reveal && !isSolved;
  const missing = answer - inside.length;
  const wanted = env.hint > 1 && hasPlaces ? (missing > 0 ? ids.filter((id) => !inside.includes(id)).slice(0, missing) : inside.slice(answer)) : [];
  const isAskingToCheck = isActive && (rested === collected || (hasPlaces && missing === 0));
  /** Among small things only every fifth one shows its number, and the last one. */
  const numberAt = (i: number) => (i < counted && (places.size >= ROOM_FOR_NUMBER || (i + 1) % FIVE === 0 || i + 1 === counted) ? i + 1 : null);

  const piece = (id: string, { x, y, tilt }: Spot, size: number, number: number | null) => (
    <DragPiece
      key={id}
      id={id}
      label={number === null ? name : t(S.counted, { name, n: n(number) })}
      disabled={reveal || isSolved}
      className={cx('count-piece', wanted.includes(id) && 'count-wanted')}
      style={{ ...placeAt({ x: x - size / 2, y: y - size / 2, width: size, height: size }), '--piece-w': `${size}px`, '--size': `${size}px`, '--zoom': 1 } as CSSProperties}
    >
      <Body resource={resource} tilt={tilt} number={number} />
    </DragPiece>
  );
  const corner = { bottom: -BUTTON_BELOW, insetInlineEnd: shape.opening.x * 0.4 };
  return (
    <div ref={stage} className="count-stage" style={{ '--z1-speed': speed } as CSSProperties} {...WATCH_KEYS}>
      <DragArea
        env={env}
        // It tells what is in the basket now, which says more than "placed".
        api={{ sfx: api.sfx, announce: () => {} }}
        onDrop={drop}
        // Whoever pulls a thing out of the basket does not want it there. When a menu opens, it only falls back.
        onMiss={(pieceId) => isActive && latest.current.includes(pieceId) && drop({ pieceId, targetId: TABLE })}
        // Every thing has only one other place, so a tap or a key is enough.
        placeFor={(pieceId) => (latest.current.includes(pieceId) ? TABLE : BASKET)}
        help={t(S.howTo)}
      >
        <div className="count-place" style={placeAt(plan.table)}>
          <DropTarget id={TABLE} label={t(S.table)} accepts={(id) => inside.includes(id)} className="count-target">
            <Tray room={{ ...plan.table, x: 0, y: 0 }} paint="leaf" label={t(S.table)}>
              {ids.map((id, i) => !inside.includes(id) && piece(id, table.spots[i], table.size, null))}
            </Tray>
          </DropTarget>
        </div>
        {letters > 0 && (
          <Name trays={[plan.table]} letters={letters}>
            {name}
          </Name>
        )}
        <div className="count-place" style={placeAt(plan.basket)}>
          <div className={cx('count-check', isAskingToCheck && 'count-wanted')} style={{ ...corner, '--cap': `${shape.button}px` } as CSSProperties}>
            <RoundButton icon="check" label={t(S.ready)} color="leaf" disabled={!isActive || inside.length === 0} onClick={check} />
          </div>
          <DropTarget id={BASKET} label={t(S.basket)} role="group" aria-label={t(S.inside, { n: n(inside.length) })} className="z1-paint count-target count-basket" data-paint="wood">
            <BasketArt shape={shape} />
            <div className="count-room" style={placeAt(shape.inside)}>
              {hasPlaces && places.spots.slice(0, answer).map(({ x, y }, i) => <i key={i} className="count-ring" style={placeAt({ x: x - places.size / 2, y: y - places.size / 2, width: places.size, height: places.size })} />)}
              {inside.map((id, i) => piece(id, places.spots[i], places.size, numberAt(i)))}
            </div>
            <Tally key={misses} count={reveal ? counted : inside.length} shape={shape} isAsking={misses > 0} />
          </DropTarget>
          <button type="button" key={misses} className="count-goal" data-asking={misses > 0 || undefined} style={{ height: shape.sign, '--sign': `${shape.sign}px` } as CSSProperties} aria-label={t(S.goal, { n: n(answer) })} {...sign}>
            <b>{n(answer)}</b>
            {env.difficulty === 1 && answer <= MOST_DOTS && <Dots count={answer} />}
            <Picture resource={resource} still alt="" />
          </button>
        </div>
      </DragArea>
    </div>
  );
}

/** Smaller dots than this are only dust. */
const LEAST_DOT = 5;

/** How many are in the basket, written on its front. */
function Tally({ count, shape, isAsking }: { count: number; shape: BasketShape; isAsking: boolean }) {
  const { n } = useLocale();
  const { opening, rim, button, height } = shape;
  const top = opening.y + opening.height;
  const line = Math.min((height - top - rim * 0.4) * 0.76, 76);
  // The button on the corner keeps its place, and the number needs as much room as two dots of a die.
  const room = opening.width - 2 * rim - button - line * 1.9;
  const dots = [1, 2, 3, 4, 5, 6].map((perLine) => {
    const { cols, rows } = dotsShape(count, perLine);
    return { perLine, size: Math.min(line * 0.36, (line * 0.8) / rows, room / cols) };
  });
  const best = dots.reduce((one, other) => (other.size > one.size ? other : one));
  return (
    <span
      className="count-tally"
      data-asking={isAsking || undefined}
      aria-hidden
      style={{ top: top + (height - top - line) / 2 - rim * 0.2, height: line, insetInline: `${opening.x + rim}px ${opening.x + button}px`, fontSize: line * 0.74, '--dot': `${best.size}px` } as CSSProperties}
    >
      {count > 0 && best.size >= LEAST_DOT && <Dots count={count} perLine={best.perLine} />}
      <b key={count}>{n(count)}</b>
    </span>
  );
}
