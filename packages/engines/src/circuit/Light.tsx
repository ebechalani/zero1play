import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { heard, useEnding, useLater, useShownSteps, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Bench, labelOf, type ShelfItem } from './Bench.tsx';
import { advise, put, turn, wayTo } from './bench.ts';
import { GoalCard, thingsOf } from './GoalCard.tsx';
import { planBench } from './layout.ts';
import type { CircuitConfig, LightRound } from './logic.ts';
import { at, isConsumer, isInsulator, isSwitch, type Cell, type Kind, type Placed } from './parts.ts';
import { simulate } from './solver.ts';
import { GOALS, PARTS, S } from './strings.ts';
import { buildTask, holds, isSolved } from './tasks.ts';
import { Tools } from './Tools.tsx';
import { useCurrent, useSwitches } from './useCurrent.ts';

/** Milliseconds: a wrong thing lies in the gap, and one picture of the goal is shown. */
const LOOK = 1500;
const SHOW = 1300;
/** Of the shown solution: one part is laid, or half a picture of the goal is looked at. */
const STEP = 700;
/** Where everything can be built in many ways, so many full boards may miss the goal before one counts as a mistake. */
const TRIES = { few: 1, many: 3 } as const;

const MISSING: Partial<Record<Kind, Phrase>> = { motor: S.missingFan, buzzer: S.missingBuzzer };

/** A circuit with something missing. Every arrangement that does what the pictures show is right. */
export function Light({ round, env, api }: StageProps<CircuitConfig, LightRound>) {
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const task = useMemo(() => buildTask(round.task, round.seed), [round]);
  const { cases, loose, places, solution, turnable } = task;
  /** Only one place, and one thing that helps. */
  const isSimple = places?.length === 1;

  const [parts, setParts] = useState<Placed[]>(task.fixed);
  const { closed, press } = useSwitches(env);
  const [chosen, setChosen] = useState<string | null>(null);
  /** Lies in the gap for a moment, although it does not help. */
  const [trying, setTrying] = useState<string | null>(null);
  /** Which picture of the goal the board shows when everything is right, one after the other. */
  const [showing, setShowing] = useState(0);
  const misses = useRef(new Set<string>());

  const { later } = useLater(env.held);
  /** What is said about the right thing was heard. */
  const [isSaid, setSaid] = useState(round.task !== 'thing');

  const isRight = useMemo(() => isSolved(parts, cases), [parts, cases]);
  const isShowing = isRight || env.reveal;
  /** The shown solution goes on from what the child has built: part by part, then the pictures of the goal, and the first one again. */
  const way = useMemo(() => (env.reveal ? wayTo(task, parts.filter(({ id }) => id !== trying), loose) : []), [env.reveal, task, parts, trying, loose]);
  const step = useShownSteps(way.length + 2 * cases.length, STEP, env);
  const picture = env.reveal ? Math.floor((step - way.length) / 2) : showing;
  const now = isShowing && picture >= 0 ? (cases[picture] ?? cases[0]) : null;
  const board = !env.reveal || step === 0 || way.length === 0 ? parts : way[Math.min(step, way.length) - 1];
  const on = now?.closed ?? (env.reveal ? [] : closed);
  const result = useCurrent(board, now ?? { closed: on }, env, api, isRight && showing === 0);
  useEnding(isRight, showing >= cases.length && isSaid, env, api);
  const isActive = !env.paused && !env.reveal && !isRight;

  /* ---------- What there is to do ---------- */

  const consumer = solution.find(({ kind }) => isConsumer(kind))!;
  const goal: Phrase = round.task in GOALS ? GOALS[round.task as keyof typeof GOALS] : (MISSING[consumer.kind] ?? S.missingLamp);
  const tell = (text: Phrase) => {
    api.announce(t(text));
    void api.say(spoken(text));
  };
  const isTold = useRef(false);
  const begin = useEffectEvent(() => {
    if (isTold.current) return;
    isTold.current = true;
    void api.say(spoken(goal));
  });
  useEffect(() => begin(), []);
  /** Whoever only sees the solution hears it, too. */
  const explain = useEffectEvent(() => {
    const missing = solution.find((part) => loose.some(({ id }) => id === part.id))!;
    void api.say(isSimple ? spoken(S.missing, { part: spoken(PARTS[missing.kind]) }) : spoken(goal));
  });
  useEffect(() => {
    if (env.reveal) explain();
  }, [env.reveal]);

  const element = (id: string) => stage.current!.querySelector(`[data-id="${id}"]`);

  /* ---------- Moves ---------- */

  const change = (next: Placed[], moved?: string) => {
    setParts(next);
    if (isSolved(next, cases)) {
      api.attempt({ question: 'circuit', correct: true });
      if (round.task === 'thing') void heard(api.say(spoken(S.metal)), env.speed).then(() => setSaid(true));
      return setChosen(null);
    }
    const { shorted } = simulate(next, { closed });
    if (isSimple) {
      if (!moved) return;
      api.attempt({ question: 'circuit', correct: false });
      const part = next.find(({ id }) => id === moved)!;
      tell(isInsulator(part.kind) ? S.blocked : shorted.length > 0 ? S.tooMuch : next.some(({ kind }) => kind === 'battery') ? S.open : S.empty);
      setTrying(moved);
      return;
    }
    if (shorted.length > 0) tell(S.tooMuch);
    const needed = loose.filter(({ id }) => solution.some((part) => part.id === id)).length;
    const laid = next.filter(({ id }) => loose.some((part) => part.id === id));
    if (laid.length < needed || needed === 0) return;
    const known = misses.current.size;
    misses.current.add(laid.map(({ id, x, y, rot }) => `${id}${x}${y}${rot}`).sort().join());
    const count = misses.current.size;
    const isMistake = count > known && count === (places ? TRIES.few : TRIES.many) + 1;
    if (isMistake) api.attempt({ question: 'circuit', correct: false });
    if (shorted.length > 0) return;
    // The voice says it the first time, and when it counts. In between it would only be a nuisance.
    if (count > known && (known === 0 || isMistake)) tell(S.notYet);
    else queueMicrotask(() => api.announce(t(S.notYet)));
  };
  const takeBack = () => {
    setParts(parts.filter(({ id }) => id !== trying));
    setTrying(null);
  };
  const giveUp = useEffectEvent(takeBack);
  useEffect(() => (trying === null ? undefined : later(() => giveUp(), LOOK / env.speed)), [trying, env.speed, later]);

  const move = (pieceId: string, cell: Cell | null) => {
    if (pieceId === trying) return takeBack();
    // Whoever has the next idea already does not wait until the last one has gone home.
    setTrying(null);
    if (!cell) {
      setChosen(null);
      return change(parts.filter(({ id }) => id !== pieceId));
    }
    setChosen(places ? null : pieceId);
    change(put(parts, loose.find(({ id }) => id === pieceId)!, cell, task), pieceId);
  };
  const rotate = (part: Placed) => {
    if (!isActive) return;
    if (part.id === trying) return takeBack();
    // A battery between two cables is only interesting the other way round.
    const next = turn(parts, part.id, turnable.includes(part.id) ? 2 : 1);
    api.sfx('turn');
    change(next);
  };
  const tap = (part: Placed) => {
    if (!isActive) return;
    setChosen(loose.some(({ id }) => id === part.id) ? part.id : null);
    if (!isSwitch(part.kind)) return rotate(part);
    api.sfx('flip');
    press(part);
    const isOn = !closed.includes(part.id);
    queueMicrotask(() => api.announce(labelOf(part, result, isOn ? [part.id] : [], { t, n })));
  };

  /** When everything is right, the board shows one picture of the goal after the other. */
  useEffect(() => {
    if (!isRight || showing >= cases.length) return;
    return later(() => setShowing(showing + 1), SHOW / env.speed);
  }, [isRight, showing, cases.length, env.speed, later]);
  const cheer = useEffectEvent(() => {
    for (const { id, kind } of solution) if (isConsumer(kind)) api.sparkle(element(id));
  });
  useEffect(() => {
    if (isRight && !env.reveal) cheer();
  }, [isRight, env.reveal]);

  /* ---------- Help ---------- */

  const advice = useMemo(() => (env.hint > 0 && !isShowing ? advise(task, parts, loose) : null), [env.hint, isShowing, task, parts, loose]);
  /** The second hint helps with one stud. For the others the child has the first one again. */
  const spot = advice && advice.kind !== 'none' ? `${advice.cell.x} ${advice.cell.y}` : null;
  const [helped, setHelped] = useState<{ hint: number; spot: string | null }>({ hint: 0, spot: null });
  if (env.hint !== helped.hint) setHelped({ hint: env.hint, spot });
  const isShown = env.hint > 1 && spot === helped.spot;
  const wanted = advice?.kind === 'turn' || (advice?.kind === 'put' && isShown) ? advice.piece : null;
  const free = places?.filter((cell) => !at(parts, cell)) ?? [];
  /** Of many gaps the first hint shows one. Of the last one everybody knows, so something that does not help is put aside. */
  const aside = places && free.length < 2 && env.hint > 0 && !isShowing ? loose.find(({ id }) => ![...solution, ...parts].some((part) => part.id === id))?.id : undefined;
  const glowing = isShowing ? [] : advice?.kind === 'put' ? [advice.cell] : advice?.kind === 'turn' ? [advice.cell] : free;

  /** What a hint shows is also said. */
  const guide = useEffectEvent(() => {
    const name = (id: string) => ({ part: spoken(PARTS[loose.find((part) => part.id === id)!.kind]) });
    if (advice?.kind === 'turn') void api.say(spoken(S.turnThis));
    else if (advice?.kind === 'put') void api.say(isShown ? spoken(S.belongs, name(advice.piece)) : aside ? spoken(S.useless, name(aside)) : spoken(S.here));
  });
  useEffect(() => {
    if (env.hint > 0) guide();
  }, [env.hint]);

  /** A dark lamp alone is no success yet: ticks begin with the first picture that is true and has something working. */
  const isBegun = cases.some((each) => Object.values(each.wants).some((want) => want !== 'off') && holds(board, each));

  const plan = useMemo(() => {
    const { switches, results } = thingsOf(task);
    return size.width === 0 ? null : planBench({ ...size, ...task, scale: env.scale, parts: loose.length, cases: isSimple ? 0 : cases.length, switches: switches.length, results: results.length, tools: places ? 0 : 2 });
  }, [size, task, env.scale, loose, cases, places, isSimple]);

  const shelf = loose.map((part): ShelfItem => ({ id: part.id, part, isAway: board.some(({ id }) => id === part.id), look: part.id === aside ? 'aside' : part.id === wanted ? 'hint' : undefined }));
  return (
    <div ref={stage} className="ci-stage" data-calm={env.reducedMotion || undefined}>
      {plan && (
        <Bench
          env={env} api={api} plan={plan} cols={task.cols} rows={task.rows}
          parts={board} result={result} closed={on} out={now?.out}
          isActive={isActive}
          isLoose={({ id }) => loose.some((part) => part.id === id)}
          isTurnable={({ id }) => turnable.includes(id)}
          places={places} shelf={shelf} chosen={chosen} glowing={glowing}
          ghost={isShown && advice?.kind === 'put' ? advice.part : null}
          wanted={wanted}
          onTap={tap} onTurn={rotate} onMove={move}
          goal={plan.goal && <GoalCard task={task} text={goal} box={plan.goal} done={cases.map((each) => isBegun && holds(board, each))} current={now ? cases.indexOf(now) : null} api={api} />}
          tools={plan.tools && <Tools box={plan.tools} part={isActive ? parts.find(({ id }) => id === chosen) : undefined} onTurn={rotate} onAway={({ id }) => move(id, null)} />}
        />
      )}
    </div>
  );
}
