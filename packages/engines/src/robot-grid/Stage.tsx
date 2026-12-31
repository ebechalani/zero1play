import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useReducer, useRef, useState, type KeyboardEvent } from 'react';
import type { Expression } from '@zero1/core';
import { DragArea, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { advise } from './advise.ts';
import { BeadString, numberAt, numberOf } from './BeadString.tsx';
import { Board, type Pose } from './Board.tsx';
import { Buttons, newBeadOf, pieceOf, Shelf, SHELF } from './Controls.tsx';
import { fly } from './fly.ts';
import { fitString, gapId, placeOfGap, planStage } from './layout.ts';
import type { RobotConfig, RobotRound } from './logic.ts';
import { beadAt, count, edit, find, fromBlocks, isRing, newRing, nextPlace, placeOf, toBlocks, type Edit, type NewBead, type Work } from './program.ts';
import './robot-grid.css';
import { COMMANDS, DIRECTION_NAMES, S } from './strings.ts';
import { useWalk } from './useWalk.ts';
import { DIRECTIONS, runProgram, same, type Cell, type Run } from './world.ts';

/** One step takes this long at normal speed. */
const PACE = 420;
/** The answer is built and walked in this time, because the game goes on by itself afterwards. */
const SHOW = { build: 1500, walk: 3600 } as const;
/** A second tap this soon after play is not meant for the stop button that has just taken its place. */
const DOUBLE_TAP = 500;

export function Stage({ round, env, api }: StageProps<RobotConfig, RobotRound>) {
  const { map, control, commands, repeat, maxBlocks } = round;
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const goal = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);

  /* ---------- The program ---------- */

  const ids = useRef(0);
  const newId = () => `bead-${(ids.current += 1)}`;
  const [starter] = useState(() => fromBlocks(round.starter, newId));
  const emptyRing = starter.find((bead) => isRing(bead) && bead.body.length === 0);
  const [work, change] = useReducer((work: Work, action: Edit) => edit(work, action, maxBlocks), { program: starter, into: emptyRing?.id ?? null, past: [] });
  const { program } = work;
  const used = count(program);
  const isFull = used >= maxBlocks;
  /** Somebody pressed play, but there is nothing to play. */
  const [isCalling, setCalling] = useState(false);
  /** The last run that did not arrive. Its marks stay until the program changes. */
  const [missed, setMissed] = useState<Run | null>(null);

  const blocks = useMemo(() => toBlocks(program), [program]);
  const advice = useMemo(() => (env.hint > 0 && !env.reveal ? advise(round, program) : null), [env.hint, env.reveal, round, program]);
  const isShown = env.hint > 1;
  const wanted = !isShown ? null : advice?.kind === 'next' ? advice.command : advice?.kind === 'bead' ? advice.instead : null;
  /** The marker on the string. The second hint puts it where something is missing. */
  const next = isShown && advice?.kind === 'next' ? advice.place : nextPlace(work);

  /* ---------- The robot ---------- */

  const pace = PACE / env.speed;
  const { walk, start, step, go, stop } = useWalk({
    // The player also pauses the game while the answer is shown, but then the robot shows it.
    paused: env.paused && !env.reveal,
    onStep: ({ command, x, y, bump, item }, number) => {
      api.sfx(bump ? 'bump' : item !== null ? 'collect' : command.startsWith('turn') ? 'turn' : 'step');
      if (item !== null) api.sparkle(stage.current!.querySelectorAll('.rg-item')[item]);
      if (walk?.playing) return;
      sayName(command);
      say(t(S.walked, { n: n(number), bead: beadName(command), cell: cellName({ x, y }) }));
    },
    onEnd: (run, playing) => (env.reveal ? undefined : answer(run, playing)),
  });
  const isWalking = walk !== null && walk.playing && !walk.end;
  const isThere = walk?.end === 'arrived';
  const answer = (run: Run, playing: boolean) => {
    if (run.success) {
      api.sparkle(goal.current);
      api.attempt({ question: 'program', correct: true });
      say(t(S.arrived));
      api.complete();
      return;
    }
    // Somebody who looks at every single step, or at the program with the mistake, has not answered yet.
    if (playing && program !== starter) api.attempt({ question: 'program', correct: false });
    setMissed(run);
    const last = run.steps.at(-1);
    if (last?.bump) say(t(S.bumped, { n: numberOf(program, beadAt(program, last.path)!.id, n) }));
    else if (run.incomplete) tell(S.missing);
    else say(t(S.notThere));
  };

  const stepNow = walk && walk.done > 0 ? walk.run.steps[walk.done - 1] : null;
  /** The bead that runs, and the ring around it. */
  const [runningId, ringId] = stepNow && !walk!.end ? [beadAt(program, stepNow.path)?.id, stepNow.path.length > 1 ? program[stepNow.path[0]]?.id : undefined] : [];
  const spot = stepNow ?? map.start;
  const walked = walk ? walk.run.steps.slice(0, walk.done) : (missed?.steps ?? []);
  const taken = new Set([...map.items.keys()].filter((i) => same(map.items[i], map.start) || (walk && walked.some((step) => step.item === i))));
  const lastStep = missed?.steps.at(-1);
  const bumpedBead = lastStep?.bump ? beadAt(program, lastStep.path) : undefined;
  /** The robot turns by quarters. Its angle goes on counting, so that it never spins back the long way. */
  const angle = useAngle(DIRECTIONS.indexOf(spot.dir) * 90);
  const pose: Pose = { x: spot.x, y: spot.y, dir: spot.dir, angle };
  const isBump = stepNow?.bump === true && !walk?.end;
  const bump = useMemo(() => (isBump ? { key: walk!.done, dir: stepNow!.dir } : null), [isBump, walk, stepNow]);
  const face: Expression = isThere
    ? 'celebrating'
    : stepNow?.bump
      ? 'surprised'
      : walk?.end === 'missed'
        ? 'thinking'
        : isWalking
          ? 'walking'
          : missed
            ? 'encouraging'
            : 'idle';

  /* ---------- Editing ---------- */

  const isActive = !env.paused && !env.reveal && !isWalking && !isThere;
  const say = (text: string) => api.announce(text);
  /** What nobody can see on the map has to be heard. */
  const tell = (text: Phrase) => {
    say(t(text));
    void api.say(spoken(text));
  };
  /** The drag area says where a piece has gone. This comes after it, and only the last words are read out. */
  const sayLast = (text: string) => queueMicrotask(() => say(text));
  const beadName = (type: NewBead) => t(COMMANDS[type].name);
  /** For everybody who cannot read the arrows yet. */
  const sayName = (type: NewBead) => void api.say(spoken(COMMANDS[type].name));
  const cellName = ({ x, y }: Cell) => t(S.cell, { x: n(x + 1), y: n(y + 1) });
  const act = (action: Edit) => {
    if (!isActive) return;
    // Whoever changes the program wants to see it from the start.
    stop();
    setMissed(null);
    setCalling(false);
    change(action);
  };
  const remove = (id: string) => {
    const bead = find(program, id);
    if (!bead || !isActive) return;
    act({ type: 'remove', id });
    api.sfx('whoosh');
    sayLast(t(S.removed, { bead: beadName(bead.type) }));
  };

  const heldBead = () => stage.current!.querySelector<HTMLElement>('[data-view="held"]')?.dataset.piece ?? null;
  const putBack = () => stage.current!.querySelector('.z1-drag-area')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  /** The bead that was in hand when the last piece was taken, and the one that makes room for that piece. */
  const hand = useRef<{ before: string | null; leaving: string | null }>({ before: null, leaving: null });
  const pick = (pieceId: string) => {
    hand.current = { before: heldBead(), leaving: null };
    sayName(newBeadOf(pieceId) ?? find(program, pieceId)!.type);
  };
  /** The bead that the second hint wants to exchange, if this command is the right one. */
  const markedFor = (type: NewBead) => (type === wanted && advice?.kind === 'bead' ? advice.id : null);

  /** One tap or one key is enough for a command, because its place is known. For a bead on the string the child chooses one. */
  const placeFor = (pieceId: string) => {
    const type = newBeadOf(pieceId);
    if (!type) return undefined;
    const old = hand.current.before ?? markedFor(type);
    if (old && type !== 'repeat' && !isRing(find(program, old))) {
      hand.current.leaving = old;
      return gapId(placeOf(program, old)!);
    }
    if (isFull) {
      sayLast(t(S.full));
      return null;
    }
    // A ring does not go into another one, but behind it.
    return gapId(type === 'repeat' && next.ring !== null ? { ring: null, index: placeOf(program, next.ring)!.index + 1 } : next);
  };
  const drop = ({ pieceId, targetId }: Drop) => {
    if (targetId === SHELF) return remove(pieceId);
    const place = placeOfGap(targetId) ?? { ring: null, index: program.length };
    const type = newBeadOf(pieceId);
    if (!type) return act({ type: 'move', id: pieceId, place });
    if (type === 'repeat') return isFull ? false : act({ type: 'add', bead: newRing(newId()), place });
    const bead = { id: newId(), type };
    // Whoever drags the right command to the marked bead wants to exchange it as well.
    const marked = markedFor(type);
    const beside = marked && placeOf(program, marked);
    const leaving = hand.current.leaving ?? (beside && beside.ring === place.ring && (place.index === beside.index || place.index === beside.index + 1) ? marked : null);
    if (leaving) return act({ type: 'replace', id: leaving, bead });
    return isFull ? false : act({ type: 'add', bead, place });
  };
  const key = (event: KeyboardEvent) => {
    if (event.repeat || (event.key !== 'Delete' && event.key !== 'Backspace')) return;
    const id = heldBead() ?? (event.target as Element).closest<HTMLElement>('.rg-bead > [data-piece]')?.dataset.piece;
    if (!id) return;
    event.preventDefault();
    remove(id);
    // The bead that had the focus is gone.
    stage.current!.querySelector<HTMLElement>('.rg-shelf [data-piece]')?.focus();
  };

  /* ---------- Buttons ---------- */

  const started = useRef(-Infinity);
  const run = (playing: boolean) => {
    if (!isActive) return;
    started.current = performance.now();
    if (walk && !walk.end) return playing ? go() : step();
    if (blocks.every((block) => block.type === 'repeat' && block.body.length === 0)) {
      setCalling(true);
      return tell(S.empty);
    }
    setMissed(null);
    setCalling(false);
    start(runProgram(map, blocks), { playing, pace });
  };

  /* ---------- Help and the answer ---------- */

  const tellHint = useEffectEvent(() => {
    if (!advice) return;
    if (advice.kind === 'play') return say(t(S.hintPlay));
    if (advice.kind === 'next') return say(t(S.hintNext, { bead: beadName(advice.command), n: numberAt(program, advice.place, n) }));
    const number = numberOf(program, advice.id, n);
    if (!isShown || advice.kind === 'times') say(t(S.hintBead, { n: number }));
    else if (advice.instead) say(t(S.hintSwap, { n: number, bead: beadName(advice.instead) }));
    else say(t(S.takeOut, { bead: t(S.bead, { n: number, bead: beadName(find(program, advice.id)!.type) }) }));
  });
  // Only when somebody asks for help, not after every bead.
  useEffect(() => {
    if (env.hint > 0) tellHint();
  }, [env.hint]);

  /** Puts the solution on the string, bead by bead, and lets the robot walk it. */
  const showAnswer = useEffectEvent(() => {
    stop();
    setMissed(null);
    const beads = fromBlocks(round.solution, newId);
    const gap = Math.min(260 / env.speed, SHOW.build / Math.max(1, beads.length));
    const timers = beads.map((_, i) => setTimeout(() => change({ type: 'set', program: beads.slice(0, i + 1) }), 300 + i * gap));
    timers.push(
      setTimeout(() => {
        const answer = runProgram(map, round.solution);
        start(answer, { playing: true, pace: Math.min(pace, SHOW.walk / Math.max(1, answer.steps.length)) });
      }, 300 + beads.length * gap + 250),
    );
    change({ type: 'set', program: [] });
    return () => timers.forEach(clearTimeout);
  });
  useEffect(() => (env.reveal ? showAnswer() : undefined), [env.reveal]);
  const flyIn = useEffectEvent(() => {
    const bead = program.at(-1);
    if (!env.reveal || !bead) return;
    const piece = (id: string) => stage.current!.querySelector<HTMLElement>(`[data-piece="${id}"]`);
    for (const { id, type } of isRing(bead) ? [bead, ...bead.body] : [bead]) fly(piece(pieceOf(type)), piece(id), env);
  });
  useLayoutEffect(() => flyIn(), [program]);

  /* ---------- What is seen ---------- */

  const { width, height } = size;
  const shelf: NewBead[] = repeat ? [...commands, 'repeat'] : commands;
  const free = Math.max(0, maxBlocks - used);
  const plan = useMemo(
    () =>
      width === 0
        ? null
        : planStage({ width, height, scale: env.scale, cols: map.cols, rows: map.rows, beads: maxBlocks, rings: repeat, commands: shelf.length, words: env.showWords }),
    [width, height, env.scale, map, maxBlocks, repeat, shelf.length, env.showWords],
  );
  const layout = useMemo(() => plan && fitString(plan, program, free), [plan, program, free]);

  const figure = round.robotId === null ? null : env.resource(round.robotId);
  const mapLabel = [
    t(S.map, { cols: n(map.cols), rows: n(map.rows) }),
    (figure ? t(S.figureAt, { name: t(figure.name), cell: cellName(pose) }) : t(S.robotAt, { cell: cellName(pose) })) + (control === 'turns' ? `. ${t(S.looking, { direction: t(DIRECTION_NAMES[pose.dir]) })}` : ''),
    t(S.goalAt, { cell: cellName(map.goal) }),
    map.walls.length > 0 && t(S.wallsAt, { cells: map.walls.map(cellName).join('; ') }),
    map.items.some((_, i) => !taken.has(i)) && t(S.itemsAt, { cells: map.items.filter((_, i) => !taken.has(i)).map(cellName).join('; ') }),
  ].filter(Boolean);

  return (
    <div ref={stage} className="rg-stage" data-calm={env.reducedMotion || undefined}>
      {plan && layout && (
        <DragArea
          env={{ ...env, paused: !isActive }}
          api={api}
          onPick={pick}
          placeFor={placeFor}
          onDrop={drop}
          onMiss={(pieceId) => newBeadOf(pieceId) || remove(pieceId)}
          help={t(S.howTo)}
          onKeyDown={key}
        >
          <Board
            round={round}
            env={env}
            room={plan.board}
            cell={plan.cell}
            label={mapLabel.join('. ')}
            pose={pose}
            face={face}
            pace={walk?.pace ?? pace}
            bump={bump}
            taken={taken}
            calling={(walk?.end === 'missed' && walk.run.incomplete) || missed?.incomplete === true}
            trail={walked}
            stopped={walk ? undefined : lastStep}
            way={advice?.kind === 'next' && !walk ? advice.way : []}
            won={isThere}
            goal={goal}
          />
          <BeadString
            room={plan.string}
            layout={layout}
            program={program}
            label={t(S.program, { used: n(used), room: n(maxBlocks) })}
            next={next}
            calling={isCalling}
            stateOf={(id) => (id === runningId || id === ringId ? 'lit' : advice?.kind === 'bead' && advice.id === id && !walk ? 'hint' : id === bumpedBead?.id ? 'retry' : 'idle')}
            timesState={(id) => (advice?.kind === 'times' && advice.id === id && !walk ? 'hint' : 'idle')}
            // Children count with a ring that goes round.
            timesNow={(id) => (id === ringId ? walked.filter(({ path }) => path.join() === stepNow!.path.join()).length : null)}
            spare={isShown && advice?.kind === 'bead' && !advice.instead && !walk ? advice.id : null}
            still={env.reveal}
            onInto={(ring) => isActive && change({ type: 'into', ring })}
            onTimes={(id, times) => act({ type: 'times', id, times })}
            onTakeOut={remove}
          />
          {/* After the string: keys offer the first place of the page, and that must not be the one that takes a bead out. */}
          <Shelf plan={plan} commands={shelf} words={env.showWords} wanted={wanted} full={isFull} still={env.reveal} />
          <Buttons
            plan={plan}
            walking={isWalking}
            canUndo={work.past.length > 0 && isActive}
            canClear={program.length > 0 && isActive}
            canRun={isActive}
            glowing={advice?.kind === 'play' && !walk}
            // Otherwise the drag area would take this for a tap beside the nearest place for the bead in hand.
            onTouch={putBack}
            onUndo={() => act({ type: 'undo' })}
            onClear={() => {
              act({ type: 'clear' });
              say(t(S.cleared));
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

/** Turns by at most half a circle, whichever way is shorter. */
function useAngle(wanted: number): number {
  const [angle, setAngle] = useState(wanted);
  const turned = ((((wanted - angle + 180) % 360) + 360) % 360) - 180;
  if (turned !== 0) setAngle(angle + turned);
  return angle;
}
