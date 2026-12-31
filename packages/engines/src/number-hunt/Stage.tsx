import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Expression } from '@zero1/core';
import { useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { Garden, type Remark } from './Garden.tsx';
import { besides, farFrom, isArrow } from './ground.ts';
import { plotOf } from './layout.ts';
import type { GardenRound, NumberHuntConfig } from './logic.ts';
import './number-hunt.css';
import { CanButton, Sign } from './Sign.tsx';
import { fits, reasonOf } from './stones.ts';
import { S } from './strings.ts';
import { looksRight, useSnail } from './useSnail.ts';
import { useWalk } from './useWalk.ts';
import { useWords } from './useWords.ts';

/** Milliseconds. */
const REMARK_TIME = { right: 1700, wrong: 3600 };
const FACE_TIME = 1200;
/** After the second hint another stone glows when nothing was found for so long. */
const NEXT_GLOW = 9000;
/** While the garden blooms: a moment for the last flower, the notes, and a look at everything. */
const BLOOM = { first: 450, note: 130, look: 1000 };
const TUNE = [60, 64, 67, 72, 76, 79, 84];

export function Stage({ round, roundIndex, env, api }: StageProps<NumberHuntConfig, GardenRound>) {
  const t = useT();
  const words = useWords(round);
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const { stones } = round;
  const right = useMemo(() => stones.flatMap((stone, id) => (fits(round, stone) ? [id] : [])), [round, stones]);

  const [flowers, setFlowers] = useState<readonly number[]>([]);
  /** Stones that do not fit, and how often they had to say so. */
  const [tried, setTried] = useState<ReadonlyMap<number, number>>(new Map());
  const [remark, setRemark] = useState<Remark | null>(null);
  const [pours, setPours] = useState(0);
  const [face, setFace] = useState<Expression>('idle');
  const [isTouched, setTouched] = useState(false);
  const [hasBloomed, setBloomed] = useState(false);
  const left = right.filter((id) => !flowers.includes(id));
  const isWon = left.length === 0;
  const isActive = !env.paused && !env.reveal && !isWon;
  useEnding(isWon, hasBloomed, env, api);

  /* ---------- Watering ---------- */

  const water = (id: number) => {
    if (!isActive) return;
    const stone = stones[id];
    const reason = reasonOf(round, stone);
    const isRight = right.includes(id);
    setPours(pours + 1);
    setRemark({ stone: id, isRight, text: words.reason(reason), count: (remark?.count ?? 0) + 1 });
    if (flowers.includes(id)) return api.sfx('tap');
    // Every flower is one question. Whoever guesses in between did not find the next one at first sight.
    const question = `flower-${flowers.length + 1}`;
    if (isRight) {
      setFlowers([...flowers, id]);
      setFace('happy');
      api.attempt({ question, correct: true });
      api.sparkle(stage.current!.querySelector(`[data-stone="${id}"]`));
      api.announce(words.spokenReason(reason));
      return;
    }
    setTried(new Map(tried).set(id, (tried.get(id) ?? 0) + 1));
    setFace('thinking');
    if (tried.has(id)) api.sfx('retry');
    else api.attempt({ question, correct: false });
    void api.say(words.spokenReason(reason));
  };
  const walk = useWalk({ round, env, api, onWater: water });

  const begin = () => {
    if (!isActive) return false;
    setTouched(true);
    return true;
  };
  const goTo = (id: number) => begin() && walk.goTo(id);
  // The stones get the same function all the time, so that only those are drawn again that have changed.
  const press = useEffectEvent((id: number) => {
    if (!begin()) return;
    if (id === walk.goal) walk.water();
    else walk.goTo(id);
  });
  const pressStone = useCallback((id: number) => press(id), []);

  /* ---------- What is shown for a while ---------- */

  const { speed, paused } = env;
  useEffect(() => {
    if (!remark || paused) return;
    const timer = setTimeout(() => setRemark((now) => (now === remark ? null : now)), REMARK_TIME[remark.isRight ? 'right' : 'wrong'] / speed);
    return () => clearTimeout(timer);
  }, [remark, paused, speed]);
  useEffect(() => {
    if (face === 'idle') return;
    const timer = setTimeout(() => setFace('idle'), FACE_TIME);
    return () => clearTimeout(timer);
  }, [face, pours]);

  const [played, setPlayed] = useState(0);
  const blooms = isWon && !env.reveal && !hasBloomed && !paused;
  const bloom = useEffectEvent(() => {
    if (played === 0) api.announce(t(S.done));
    if (played === TUNE.length) return setBloomed(true);
    api.note(TUNE[played], { instrument: 'harp', volume: 0.6 });
    setPlayed(played + 1);
  });
  useEffect(() => {
    if (!blooms) return;
    const timer = setTimeout(() => bloom(), (played === 0 ? BLOOM.first : played === TUNE.length ? BLOOM.look : BLOOM.note) / speed);
    return () => clearTimeout(timer);
  }, [blooms, played, speed]);

  /* ---------- What is said, and hints ---------- */

  const hear = () => {
    if (!env.paused) void api.say(env.hint > 0 && left.length > 0 ? words.spokenTip(left.map((id) => stones[id])) : words.quest);
  };
  const begins = useEffectEvent(() => void api.say(words.quest));
  const wasPaused = useRef(true);
  useEffect(() => {
    if (!isActive || !wasPaused.current) return;
    wasPaused.current = false;
    begins();
  }, [isActive]);

  const nearest = (least = 1) => left.toSorted((a, b) => far(a, least) - far(b, least))[0] ?? null;
  const far = (id: number, least: number) => {
    const steps = farFrom(round, walk.goal, id);
    return steps < least ? 50 - steps : steps;
  };
  const [glow, setGlow] = useState<number | null>(null);
  const point = useEffectEvent(() => setGlow(nearest(0)));
  const help = useEffectEvent(() => {
    if (env.hint > 1) point();
    hear();
  });
  useEffect(() => {
    if (env.hint > 0) help();
  }, [env.hint]);
  const isGlowing = glow !== null && left.includes(glow);
  useEffect(() => {
    if (env.hint < 2 || isGlowing || !isActive) return;
    const timer = setTimeout(point, NEXT_GLOW / speed);
    return () => clearTimeout(timer);
  }, [env.hint, isGlowing, isActive, speed, flowers.length]);

  /** The very first garden shows how it goes. */
  const [invited] = useState(() => (env.difficulty === 1 && roundIndex === 0 ? nearest(2) : null));
  const call = !isActive ? null : isGlowing ? { stone: glow, kind: 'glow' as const } : invited !== null && !isTouched ? { stone: invited, kind: 'invite' as const } : null;

  /* ---------- The snail ---------- */

  const isStrolling = round.hasSnail && !env.reducedMotion;
  const busy = [walk.at, walk.goal, ...(isGlowing ? [glow] : [])];
  const snail = useSnail({ round, runs: isStrolling && isActive, speed, busy });

  /* ---------- Keys ---------- */

  const byKey = useEffectEvent((event: Pick<globalThis.KeyboardEvent, 'key' | 'preventDefault' | 'altKey' | 'ctrlKey' | 'metaKey'>) => {
    if (!isArrow(event.key) || event.altKey || event.ctrlKey || event.metaKey || size.width === 0) return;
    event.preventDefault();
    const next = besides(round, plotOf(size, round, env.scale).isTurned, walk.goal, event.key);
    goTo(next);
    stage.current!.querySelector<HTMLElement>(`[data-stone="${next}"]`)?.focus({ preventScroll: true });
  });
  useEffect(() => {
    // Also when nothing has the focus yet: the arrow keys are the first idea of many children.
    const listen = (event: globalThis.KeyboardEvent) => {
      if (event.target === document.body) byKey(event);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  const plot = useMemo(() => (size.width === 0 ? null : plotOf(size, round, env.scale)), [size, round, env.scale]);
  const names = stones.map(words.name);
  if (!plot) return <div ref={stage} className="nh-stage" />;

  const isReady = walk.hasArrived && isActive && !flowers.includes(walk.at) && !tried.has(walk.at);
  const isOver = isWon || env.reveal;
  return (
    <div
      ref={stage}
      className="nh-stage"
      data-wide={plot.isWide || undefined}
      data-calm={env.reducedMotion || undefined}
      style={{ '--panel': `${plot.panel}px` } as CSSProperties}
      onKeyDown={(event: KeyboardEvent) => byKey(event)}
    >
      <Garden
        round={round}
        plot={plot}
        names={names}
        flowers={env.reveal ? [...flowers, ...left] : flowers}
        tried={tried}
        call={call}
        friend={{ id: env.friend, at: walk.at, goal: walk.goal, pace: walk.pace, isWalking: !walk.hasArrived, face: isOver ? 'celebrating' : !walk.hasArrived ? 'walking' : face }}
        snail={isStrolling && !isOver ? { at: snail.at, time: snail.time, looksRight: looksRight(round, plot.isTurned, snail.from, snail.at) } : null}
        hasRestingSnail={round.hasSnail && (!isStrolling || isOver)}
        pours={pours}
        remark={env.reveal ? null : remark}
        isBlooming={isOver}
        isCalm={env.reducedMotion}
        onPress={pressStone}
        onLead={goTo}
      />
      <div className="nh-panel">
        <Sign
          quest={round}
          words={words.sign}
          tip={env.hint > 0 && isActive ? words.tip(left.map((id) => stones[id])) : null}
          found={env.reveal ? right.length : flowers.length}
          total={env.difficulty === 1 || env.hint > 0 || env.reveal ? right.length : null}
          onHear={hear}
        />
        <CanButton isReady={isReady} isCalling={isReady && env.difficulty === 1 && isTouched} pours={pours} onWater={() => begin() && walk.water()} />
      </div>
    </div>
  );
}
