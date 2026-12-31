import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Expression } from '@zero1/core';
import { useEnding, useStageSize, type PieceState, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Board, type Pose } from './Board.tsx';
import type { RobotConfig, RobotRound } from './logic.ts';
import { OrderRow } from './OrderRow.tsx';
import { onTheWay, type Answer } from './orders.ts';
import './read.css';
import { planRead } from './readLayout.ts';
import './robot-grid.css';
import { COMMANDS, DIRECTION_NAMES, S } from './strings.ts';
import { TouchTiles } from './TouchTiles.tsx';
import { useAngle } from './useAngle.ts';
import { useWalk } from './useWalk.ts';
import { ahead, DIRECTIONS, runProgram, same, type Cell, type Command, type Direction, type Run } from './world.ts';

/** One step takes this long at normal speed, and the whole row at most so long. */
const PACE = 420;
const WHOLE = 4200;
/** How long a tile shows that it is not the one, or the robot that it has arrived. */
const MOMENT = 700;
/** Every right step is the next note of a tune that goes upwards. Five notes that always sound well together. */
const TUNE = [60, 62, 64, 67, 69];
const noteFor = (step: number) => TUNE[step % 5] + 12 * Math.min(2, Math.floor(step / 5));

/** Which way a tile lies, seen from another one in the same row or column. */
function directionTo(from: Cell, to: Cell): Direction | null {
  if (same(from, to) || (from.x !== to.x && from.y !== to.y)) return null;
  return from.x === to.x ? (to.y < from.y ? 'up' : 'down') : to.x < from.x ? 'left' : 'right';
}

/** The orders are there already, and the child follows them: step by step with the robot, tile by tile, or only with the eyes. */
export function ReadStage({ round, roundIndex, env, api, answer }: StageProps<RobotConfig, RobotRound> & { answer: Answer }) {
  const { map, control, solution } = round;
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const goal = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const orders = useMemo(() => solution.map(({ type }) => type as Command), [solution]);
  const run = useMemo(() => runProgram(map, solution), [map, solution]);
  const { steps } = run;

  /* ---------- What the child has done ---------- */

  /** So many orders are followed already. */
  const [done, setDone] = useState(0);
  /** The same, known at once: a quick finger comes over several tiles before the screen is drawn again. */
  const followed = useRef(0);
  const [isFound, setFound] = useState(false);
  const [isOver, setOver] = useState(false);
  const [shake, setShake] = useState(0);
  /** What a tile answers for a moment, and the tiles that were not the last one. */
  const [reply, setReply] = useState<{ cell: Cell; key: number; isRight: boolean } | null>(null);
  const [tried, setTried] = useState<Cell[]>([]);
  useEnding(isFound, isOver, env, api);

  const { walk, start, stop } = useWalk<Run>({
    paused: env.paused && !env.reveal,
    onStep: ({ command, item }) => {
      api.sfx(command.startsWith('turn') ? 'turn' : 'step');
      if (item !== null) pickUp(item);
    },
    onEnd: () => (env.reveal ? undefined : arrive()),
  });
  const pickUp = (item: number) => {
    api.sfx('collect');
    api.sparkle(stage.current!.querySelectorAll('.rg-item')[item]);
  };
  const arrive = () => {
    api.sfx('open');
    api.sparkle(goal.current);
    api.announce(t(S.found));
    setOver(true);
  };
  /** The last step still glides. */
  const arriveSoon = useEffectEvent(arrive);
  useEffect(() => {
    if (!isFound || answer !== 'steps') return;
    const timer = setTimeout(() => arriveSoon(), PACE / env.speed);
    return () => clearTimeout(timer);
  }, [isFound, answer, env.speed]);

  const isActive = !env.paused && !env.reveal && !isFound;
  const lead = walk ? walk.done : answer === 'steps' ? done : 0;
  const spot = lead > 0 ? steps[lead - 1] : map.start;
  /** Where the child is on the way. */
  const here: Cell = answer === 'end' ? map.start : done > 0 ? steps[done - 1] : map.start;
  const isStep = (index: number) => !orders[index].startsWith('turn');

  const flash = (cell: Cell, isRight: boolean) => setReply((before) => ({ cell, isRight, key: (before?.key ?? 0) + 1 }));
  useEffect(() => {
    if (!reply) return;
    const timer = setTimeout(() => setReply(null), MOMENT / env.speed);
    return () => clearTimeout(timer);
  }, [reply, env.speed]);

  const greet = (cell: Cell) => {
    api.sfx('tap');
    flash(cell, true);
    return true;
  };
  const refuse = (cell: Cell, question: string) => {
    api.attempt({ question, correct: false });
    api.announce(t(S.anotherTile));
    flash(cell, false);
    setShake((count) => count + 1);
    return false;
  };
  const isStone = (cell: Cell) => map.walls.some((wall) => same(wall, cell));
  const knock = (cell: Cell) => {
    api.sfx('bump');
    flash(cell, false);
    return false;
  };
  const cellName = ({ x, y }: Cell) => t(S.cell, { x: n(x + 1), y: n(y + 1) });
  const beadName = (index: number) => t(COMMANDS[orders[index]].name);

  const find = (question: string) => {
    api.attempt({ question, correct: true });
    setFound(true);
    if (answer !== 'steps') start(run, { playing: true, pace: Math.min(PACE, WHOLE / steps.length) / env.speed });
  };
  /** These orders were followed, and the last of them is `index`. */
  const goOn = (index: number, cell: Cell) => {
    const { item } = steps[index];
    api.note(noteFor(steps.slice(0, index).filter((_, i) => isStep(i)).length), { instrument: 'marimba' });
    followed.current = index + 1;
    setDone(index + 1);
    if (index === orders.length - 1) return find(`order-${index + 1}`);
    api.attempt({ question: `order-${index + 1}`, correct: true, quiet: true });
    api.announce(`${t(S.bead, { n: n(index + 1), bead: beadName(index) })}. ${cellName(steps[index])}`);
    if (answer !== 'steps') return flash(cell, true);
    api.sfx(isStep(index) ? 'step' : 'turn');
    void api.say(spoken(COMMANDS[orders[index]].name));
    if (item !== null) pickUp(item);
  };

  /** Returns true when a finger that leads the way may go on. */
  const touch = (cell: Cell): boolean => {
    const now = followed.current;
    if (!isActive || now === orders.length) return false;
    if (answer === 'end') {
      if (same(cell, map.start)) return greet(cell);
      if (isStone(cell)) return knock(cell);
      if (same(cell, map.goal)) {
        find('end');
        return true;
      }
      setTried((before) => (before.some((other) => same(other, cell)) ? before : [...before, cell]));
      return refuse(cell, 'end');
    }
    if (answer === 'path') {
      const { is, order } = onTheWay(map, steps, now, cell);
      if (is === 'known') return greet(cell);
      if (is === 'other') return isStone(cell) ? knock(cell) : refuse(cell, `order-${order + 1}`);
      goOn(order, cell);
      return true;
    }
    const from = now > 0 ? steps[now - 1] : map.start;
    if (same(cell, from)) return greet(cell);
    const dir = directionTo(from, cell);
    // Somewhere else on the board: a tile that hops, and nothing more.
    if (dir === null) return greet(cell) && false;
    if (dir !== steps[now].dir) return isStone(cell) ? knock(cell) : refuse(cell, `order-${now + 1}`);
    goOn(now, cell);
    return isStep(now);
  };

  /* ---------- Help and the answer ---------- */

  const isHelped = env.hint > 0 && !isFound && !env.reveal;
  const nextStep = orders.findIndex((_, i) => i >= done && isStep(i));
  /** With `end`, a hint leads over the first half of the way, and the second one nearly to its end. */
  const shown = answer !== 'end' || !isHelped ? 0 : env.hint > 1 ? orders.length - 1 : Math.ceil(orders.length / 2);
  const tellHint = useEffectEvent(() => {
    if (!isActive) return;
    if (answer === 'end') return api.announce(t(S.hintSoFar, { n: n(shown), cell: cellName(steps[shown - 1]) }));
    api.announce(t(S.hintOrder, { bead: beadName(done) }));
    void api.say(spoken(COMMANDS[orders[done]].name));
  });
  useEffect(() => {
    if (env.hint > 0) tellHint();
  }, [env.hint]);

  const showAnswer = useEffectEvent(() => {
    followed.current = 0;
    setDone(0);
    start(run, { playing: true, pace: Math.min(PACE / env.speed, WHOLE / steps.length) });
    return stop;
  });
  useEffect(() => (env.reveal ? showAnswer() : undefined), [env.reveal]);

  /* ---------- What is seen ---------- */

  const { width, height } = size;
  const plan = useMemo(
    () => (width === 0 ? null : planRead({ width, height, scale: env.scale, cols: map.cols, rows: map.rows, beads: orders.length + 1 })),
    [width, height, env.scale, map, orders.length],
  );
  const angle = useAngle(DIRECTIONS.indexOf(spot.dir) * 90);
  const pose: Pose = { x: spot.x, y: spot.y, dir: spot.dir, angle };
  const isThere = isOver || walk?.end === 'arrived';
  const isWalking = walk !== null && !walk.end;
  const running = isWalking ? walk.done - 1 : null;
  // At the easy level the next order always glows. Later one has to keep the place oneself, until a hint shows it.
  const current = running ?? (isFound || env.reveal ? null : answer === 'steps' ? done : !isHelped ? null : answer === 'path' ? done : shown - 1);
  const stateOf = (index: number): PieceState => {
    const followed = isWalking || isThere ? index < lead && index !== running : answer === 'steps' && index < done;
    return followed ? 'matched' : index === current && isHelped ? 'hint' : 'idle';
  };
  const taken = new Set([...map.items.keys()].filter((i) => same(map.items[i], map.start) || steps.slice(0, Math.max(lead, answer === 'path' ? done : 0)).some((step) => step.item === i)));
  /** The very first tile invites, and the second hint points at the next one. How one turns is new for everybody, so the whole first round shows it. */
  const isLesson = roundIndex === 0 && (done === 0 || (answer === 'steps' && control === 'turns'));
  const target = steps[answer === 'steps' ? done : nextStep];
  const isInviting = answer !== 'end' && isActive && target !== undefined && (isLesson || (isHelped && env.hint > 1));
  const inviting = !isInviting ? [] : answer === 'steps' && !isStep(done) ? [ahead(here, target.dir)] : [target];
  /** Tiles with the number of the order that led there. */
  const pads = orders.flatMap((_, i) => (isStep(i) && i < (answer === 'path' ? done : shown) ? [{ ...steps[i], number: i + 1 }] : []));

  const figure = round.robotId === null ? null : env.resource(round.robotId);
  const label = [
    t(S.map, { cols: n(map.cols), rows: n(map.rows) }),
    (figure ? t(S.figureAt, { name: t(figure.name), cell: cellName(pose) }) : t(S.robotAt, { cell: cellName(pose) })) + (control === 'turns' ? `. ${t(S.looking, { direction: t(DIRECTION_NAMES[pose.dir]) })}` : ''),
    map.walls.length > 0 && t(S.wallsAt, { cells: map.walls.map(cellName).join('; ') }),
  ].filter(Boolean);
  const face: Expression = isThere ? 'celebrating' : isWalking ? 'walking' : reply && !reply.isRight ? 'thinking' : 'idle';

  return (
    <div ref={stage} className="rg-stage" data-calm={env.reducedMotion || undefined} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {plan && (
        <>
          <OrderRow
            plan={plan}
            orders={orders}
            current={current}
            stateOf={stateOf}
            numbered={answer !== 'steps'}
            isFound={isThere}
            onPress={(order) => {
              api.sfx('tap');
              void api.say(spoken(COMMANDS[order].name));
            }}
          />
          <Board
            round={round}
            env={env}
            room={plan.board}
            cell={plan.cell}
            label={label.join('. ')}
            pose={pose}
            face={face}
            pace={walk?.pace ?? PACE / env.speed}
            bump={null}
            shake={shake}
            taken={taken}
            calling={false}
            trail={steps.slice(0, lead)}
            stopped={undefined}
            way={inviting}
            won={isThere}
            goal={goal}
            prize={isThere ? 'held' : isFound ? 'found' : 'hidden'}
          >
            <TouchTiles cols={map.cols} rows={map.rows} here={here} counts={answer === 'end' ? 'last' : 'each'} leads={answer === 'steps'} nameOf={cellName} onTouch={touch}>
              {!isFound && tried.map((cell) => <i key={`tried${cell.x},${cell.y}`} className="rg-tried" style={at(cell)} />)}
              {!isWalking &&
                !isThere &&
                pads.map(({ x, y, number }) => (
                  <i key={`pad${number}`} className="rg-pad" data-shown={answer === 'end' || undefined} style={at({ x, y })}>
                    <b>{n(number)}</b>
                  </i>
                ))}
              {reply && <i key={`reply${reply.key}`} className="rg-reply" data-right={reply.isRight || undefined} style={at(reply.cell)} />}
            </TouchTiles>
          </Board>
        </>
      )}
    </div>
  );
}

const at = ({ x, y }: Cell) => ({ '--x': x, '--y': y }) as CSSProperties;
