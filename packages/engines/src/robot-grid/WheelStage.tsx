import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Drawing } from '@zero1/art';
import type { Expression } from '@zero1/core';
import { DragArea, Picture, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Board, type Pose } from './Board.tsx';
import { Buttons, newBeadOf, pieceOf, Shelf } from './Controls.tsx';
import { FLAG } from './drawings.ts';
import { fly } from './fly.ts';
import { planStage } from './layout.ts';
import type { RobotConfig, RobotRound } from './logic.ts';
import './robot-grid.css';
import { COMMANDS, DIRECTION_NAMES, S } from './strings.ts';
import { useAngle } from './useAngle.ts';
import { useWalk } from './useWalk.ts';
import { closestAnswer, ROUNDS, runWheel, type WheelOrder, type WheelRun } from './wheel.ts';
import './wheel.css';
import { slotId, slotOf, Wheel, type WheelBead } from './Wheel.tsx';
import { DIRECTIONS, same, type Cell } from './world.ts';

/** One order takes this long at normal speed, and a whole run at most so long. */
const PACE = 420;
const WHOLE = 9000;
const ANSWER = 5000;
/** A second tap this soon after play is not meant for the stop button that has just taken its place. */
const DOUBLE_TAP = 500;

interface Filling {
  slots: readonly (WheelBead | null)[];
  times: number | null;
}
type Work = Filling & { past: readonly Filling[] };
function edit(work: Work, action: Partial<Filling> | 'undo'): Work {
  if (action === 'undo') return work.past.length > 0 ? { ...work.past.at(-1)!, past: work.past.slice(0, -1) } : work;
  const { slots, times, past } = work;
  return { slots, times, ...action, past: [...past, { slots, times }] };
}

/** The child fills a wheel with orders, and the robot walks as long as it turns. */
export function WheelStage({ round, roundIndex, env, api, wheel }: StageProps<RobotConfig, RobotRound> & { wheel: NonNullable<RobotRound['wheel']> }) {
  const { map, control, maxBlocks } = round;
  const { turning, orders } = wheel;
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const goal = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);

  /* ---------- What lies on the wheel ---------- */

  const ids = useRef(0);
  const newBead = (type: WheelOrder): WheelBead => ({ id: `bead-${(ids.current += 1)}`, type });
  const empty = (): (WheelBead | null)[] => Array.from({ length: maxBlocks }, () => null);
  const [work, change] = useReducer(edit, null, (): Work => ({ slots: empty(), times: turning === 'given' ? wheel.times : turning === 'set' ? ROUNDS.min : null, past: [] }));
  const { slots, times } = work;
  const types = useMemo(() => slots.map((bead) => bead?.type ?? null), [slots]);
  const isFull = slots.every((bead) => bead !== null);
  const [isCalling, setCalling] = useState(false);
  /** The last run that did not arrive. Its marks stay until something changes. */
  const [missed, setMissed] = useState<WheelRun | null>(null);

  const isHelped = env.hint > 0 && !env.reveal;
  const advice = useMemo(() => {
    if (!isHelped) return null;
    const answer = closestAnswer({ map, size: maxBlocks, orders, turning, given: wheel.times }, types, times)!;
    const slot = types.findIndex((type, i) => type !== (answer.slots[i] ?? null));
    if (slot >= 0) return { kind: 'slot' as const, slot, order: answer.slots[slot] ?? null };
    return { kind: answer.times === times ? ('play' as const) : ('times' as const) };
  }, [isHelped, map, maxBlocks, orders, turning, wheel.times, types, times]);
  const marked = advice?.kind === 'slot' ? advice.slot : null;
  const wanted = env.hint > 1 && advice?.kind === 'slot' ? advice.order : null;
  const firstEmpty = types.indexOf(null);
  const next = marked !== null && slots[marked] === null ? marked : firstEmpty >= 0 ? firstEmpty : null;

  /* ---------- The robot ---------- */

  const say = (text: string) => api.announce(text);
  /** What nobody can see on the map has to be heard. */
  const tell = (text: Phrase) => {
    say(t(text));
    void api.say(spoken(text));
  };
  const cellName = ({ x, y }: Cell) => t(S.cell, { x: n(x + 1), y: n(y + 1) });
  const beadName = (type: WheelOrder) => t(COMMANDS[type].name);

  const { walk, start, step, go, stop } = useWalk<WheelRun>({
    paused: env.paused && !env.reveal,
    onStep: ({ order, bump, item, acts, x, y, slot, round: turnNumber }, number) => {
      if (number > 1 && walk?.run.steps[number - 2]?.round !== turnNumber) api.note(67 + Math.min(12, turnNumber * 2), { instrument: 'woodblock', volume: 0.5 });
      api.sfx(bump ? 'bump' : item !== null ? 'collect' : !acts ? 'tap' : order === 'forward' || order.startsWith('go-') ? 'step' : 'turn');
      if (item !== null) api.sparkle(stage.current!.querySelectorAll('.rg-item')[item]);
      if (!walk?.playing) say(acts ? t(S.walked, { n: n(slot + 1), bead: beadName(order), cell: cellName({ x, y }) }) : t(S.noStone));
    },
    onEnd: (run, playing) => (env.reveal ? undefined : answer(run, playing)),
  });
  const answer = (run: WheelRun, playing: boolean) => {
    if (run.success) {
      api.sparkle(goal.current);
      api.attempt({ question: 'wheel', correct: true });
      say(t(S.arrived));
      api.complete();
      return;
    }
    // Somebody who looks at every single step has not answered yet.
    if (playing) api.attempt({ question: 'wheel', correct: false });
    setMissed(run);
    if (run.endless) tell(S.endless);
    else if (run.incomplete) tell(S.missing);
    else say(run.steps.at(-1)?.bump ? t(S.bumped, { n: n(run.steps.at(-1)!.slot + 1) }) : t(S.notThere));
  };

  const isWalking = walk !== null && walk.playing && !walk.end;
  const isThere = walk?.end === 'arrived';
  const stepNow = walk && walk.done > 0 ? walk.run.steps[walk.done - 1] : null;
  const lastStep = missed?.steps.at(-1);
  const spot = stepNow ?? map.start;
  const walked = walk ? walk.run.steps.slice(0, walk.done) : (missed?.steps ?? []);
  const taken = new Set([...map.items.keys()].filter((i) => same(map.items[i], map.start) || (walk && walked.some((step) => step.item === i))));
  const angle = useAngle(DIRECTIONS.indexOf(spot.dir) * 90);
  const pose: Pose = { x: spot.x, y: spot.y, dir: spot.dir, angle };
  const isBump = stepNow?.bump === true && !walk?.end;
  const bump = useMemo(() => (isBump ? { key: walk!.done, dir: stepNow!.dir } : null), [isBump, walk, stepNow]);
  const face: Expression = isThere ? 'celebrating' : stepNow?.bump ? 'surprised' : walk?.end === 'missed' ? 'thinking' : isWalking ? 'walking' : missed ? 'encouraging' : 'idle';

  /* ---------- Filling ---------- */

  const isActive = !env.paused && !env.reveal && !isWalking && !isThere;
  const act = (action: Partial<Filling> | 'undo') => {
    if (!isActive) return;
    // Whoever changes the wheel wants to see it from the start.
    stop();
    setMissed(null);
    setCalling(false);
    change(action);
  };
  const indexOf = (id: string) => slots.findIndex((bead) => bead?.id === id);
  const put = (changes: Record<number, WheelBead | null>) => act({ slots: slots.map((bead, i) => (i in changes ? changes[i] : bead)) });
  const takeOut = (slot: number) => {
    const bead = slots[slot];
    if (!bead || !isActive) return;
    put({ [slot]: null });
    api.sfx('whoosh');
    queueMicrotask(() => say(t(S.removed, { bead: beadName(bead.type) })));
  };
  const heldBead = () => stage.current!.querySelector<HTMLElement>('[data-view="held"]')?.dataset.piece ?? null;
  const putBack = () => stage.current!.querySelector('.z1-drag-area')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  /** The bead that was in hand when the last piece was taken. */
  const before = useRef<string | null>(null);
  const typeOf = (pieceId: string) => (newBeadOf(pieceId) as WheelOrder | null) ?? slots[indexOf(pieceId)]!.type;
  /** One tap is enough for an order, because its place is known: instead of the bead in hand, where the hint points, or the next empty one. */
  const placeFor = (pieceId: string) => {
    const type = newBeadOf(pieceId);
    if (!type) return undefined;
    const held = before.current ? indexOf(before.current) : -1;
    if (held >= 0) return slotId(held);
    if (type === wanted && marked !== null) return slotId(marked);
    return next === null ? null : slotId(next);
  };
  const drop = ({ pieceId, targetId }: Drop) => {
    const [slot, from] = [slotOf(targetId), indexOf(pieceId)];
    if (slot === null) return takeOut(from);
    const type = newBeadOf(pieceId) as WheelOrder | null;
    if (type) put({ [slot]: newBead(type) });
    else if (slot !== from) put({ [slot]: slots[from], [from]: slots[slot] });
    return undefined;
  };
  const key = (event: KeyboardEvent) => {
    if (event.repeat || (event.key !== 'Delete' && event.key !== 'Backspace')) return;
    const id = heldBead() ?? (event.target as Element).closest<HTMLElement>('.rg-slot [data-piece]')?.dataset.piece;
    if (!id) return;
    event.preventDefault();
    takeOut(indexOf(id));
    stage.current!.querySelector<HTMLElement>('.rg-shelf [data-piece]')?.focus();
  };

  const started = useRef(-Infinity);
  const run = (playing: boolean) => {
    if (!isActive) return;
    started.current = performance.now();
    if (walk && !walk.end) return playing ? go() : step();
    if (firstEmpty === 0 && types.every((type) => type === null)) {
      setCalling(true);
      return tell(S.emptyWheel);
    }
    setMissed(null);
    setCalling(false);
    const made = runWheel(map, types, times);
    start(made, { playing, pace: Math.min(PACE, WHOLE / made.steps.length) / env.speed });
  };

  /* ---------- Help and the answer ---------- */

  const tellHint = useEffectEvent(() => {
    if (advice?.kind === 'play') return say(t(S.hintPlay));
    if (advice?.kind === 'times') return tell(S.hintTimes);
    if (advice?.kind !== 'slot') return;
    if (env.hint > 1 && advice.order) say(t(S.hintNext, { bead: beadName(advice.order), n: n(advice.slot + 1) }));
    else say(t(S.place, { n: n(advice.slot + 1) }));
  });
  useEffect(() => {
    if (env.hint > 0) tellHint();
  }, [env.hint]);

  /** Fills the wheel before everybody's eyes and lets it turn. */
  const showAnswer = useEffectEvent(() => {
    stop();
    setMissed(null);
    const beads = wheel.slots.map(newBead);
    const gap = 420 / env.speed;
    const fill = (count: number) => change({ slots: Array.from({ length: maxBlocks }, (_, i) => (i < count ? beads[i] : null)), times: wheel.times });
    const timers = beads.map((_, i) => setTimeout(() => fill(i + 1), 300 + i * gap));
    timers.push(
      setTimeout(() => {
        const made = runWheel(map, wheel.slots, wheel.times);
        start(made, { playing: true, pace: Math.min(PACE / env.speed, ANSWER / made.steps.length) });
      }, 550 + beads.length * gap),
    );
    fill(0);
    return () => timers.forEach(clearTimeout);
  });
  useEffect(() => (env.reveal ? showAnswer() : undefined), [env.reveal]);
  const flyIn = useEffectEvent(() => {
    const bead = slots.findLast((each) => each !== null);
    if (!env.reveal || !bead) return;
    const piece = (id: string) => stage.current!.querySelector<HTMLElement>(`[data-piece="${id}"]`);
    fly(piece(pieceOf(bead.type)), piece(bead.id), env);
  });
  useLayoutEffect(() => flyIn(), [slots]);

  /* ---------- What is seen ---------- */

  const plan = useMemo(
    () =>
      width === 0
        ? null
        : planStage({ width, height, scale: env.scale, cols: map.cols, rows: map.rows, beads: maxBlocks, rings: false, wheel: true, commands: orders.length, words: env.showWords }),
    [width, height, env.scale, map, maxBlocks, orders.length, env.showWords],
  );
  const figure = round.robotId === null ? null : env.resource(round.robotId);
  const label = [
    t(S.map, { cols: n(map.cols), rows: n(map.rows) }),
    (figure ? t(S.figureAt, { name: t(figure.name), cell: cellName(pose) }) : t(S.robotAt, { cell: cellName(pose) })) + (control === 'turns' ? `. ${t(S.looking, { direction: t(DIRECTION_NAMES[pose.dir]) })}` : ''),
    t(S.goalAt, { cell: cellName(map.goal) }),
    map.walls.length > 0 && t(S.wallsAt, { cells: map.walls.map(cellName).join('; ') }),
  ].filter(Boolean);
  const isReady = isFull && !walk && !missed && (advice ? advice.kind === 'play' : roundIndex === 0 && turning !== 'set');

  return (
    <div ref={stage} className="rg-stage" data-calm={env.reducedMotion || undefined} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {plan && (
        <DragArea
          env={{ ...env, paused: !isActive }}
          api={api}
          onPick={(pieceId) => {
            before.current = heldBead();
            void api.say(spoken(COMMANDS[typeOf(pieceId)].name));
          }}
          placeFor={placeFor}
          onDrop={drop}
          onMiss={(pieceId) => {
            if (!newBeadOf(pieceId)) takeOut(indexOf(pieceId));
          }}
          help={t(S.wheelHowTo)}
          onKeyDown={key}
        >
          <Board
            round={round}
            env={env}
            room={plan.board}
            cell={plan.cell}
            label={label.join('. ')}
            pose={pose}
            face={face}
            pace={walk?.pace ?? PACE / env.speed}
            bump={bump}
            taken={taken}
            calling={missed?.incomplete === true}
            trail={walked}
            stopped={walk ? undefined : lastStep}
            way={[]}
            won={isThere}
            goal={goal}
          />
          <Wheel
            plan={plan}
            slots={slots}
            turning={turning}
            times={times}
            running={stepNow && !walk!.end ? stepNow : null}
            next={next}
            calling={isCalling}
            stateOf={(slot) => (slot === marked && !walk ? 'hint' : lastStep?.bump && lastStep.slot === slot ? 'retry' : 'idle')}
            isTimesWanted={advice?.kind === 'times' && !walk}
            still={!isActive}
            goal={round.goalId ? <Picture resource={env.resource(round.goalId)} alt="" /> : <Drawing svg={FLAG} />}
            onTimes={(value) => {
              if (!isActive) return;
              api.sfx('count');
              act({ times: value });
            }}
            onTakeOut={takeOut}
          />
          <Shelf plan={plan} commands={orders} words={env.showWords} wanted={wanted} full={isFull} still={env.reveal} />
          <Buttons
            plan={plan}
            walking={isWalking}
            canUndo={work.past.length > 0 && isActive}
            canClear={types.some((type) => type !== null) && isActive}
            canRun={isActive}
            glowing={isReady}
            onTouch={putBack}
            onUndo={() => act('undo')}
            onClear={() => {
              act({ slots: empty() });
              say(t(S.emptyWheel));
            }}
            onStep={() => run(false)}
            onPlay={() => {
              if (!isWalking) run(true);
              else if (performance.now() - started.current > DOUBLE_TAP) stop();
            }}
          />
        </DragArea>
      )}
    </div>
  );
}
