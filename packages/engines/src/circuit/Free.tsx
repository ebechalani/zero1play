import { useMemo, useRef, useState } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Bench, labelOf } from './Bench.tsx';
import { put, turn } from './bench.ts';
import { boardFor, starter } from './free.ts';
import { planBench } from './layout.ts';
import type { CircuitConfig, FreeRound } from './logic.ts';
import { at, isSwitch, type Cell, type Kind, type Placed } from './parts.ts';
import { simulate } from './solver.ts';
import { S } from './strings.ts';
import { Tools } from './Tools.tsx';
import { useCurrent, useSwitches } from './useCurrent.ts';

const NEW = 'new:';
const TOOLS = 4;
const PAST = 40;

/** A board, plenty of parts, and nothing that has to be. */
export function Free({ round, env, api }: StageProps<CircuitConfig, FreeRound>) {
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  /** As big as the stage allowed in the beginning. It stays like that, because parts lie on it. */
  const [board, setBoard] = useState<{ cols: number; rows: number } | null>(null);
  const [parts, setParts] = useState<Placed[]>([]);
  if (!board && size.width > 0) {
    const first = boardFor(size, round.parts.length, TOOLS, env.scale);
    setBoard(first);
    setParts(starter(round.start, first));
  }
  const [past, setPast] = useState<Placed[][]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [isDone, setDone] = useState(false);
  const { closed, press } = useSwitches(env);
  const result = useCurrent(parts, { closed }, env, api);
  const ids = useRef(0);
  const isActive = !env.paused && !isDone;

  const change = (next: Placed[]) => {
    setPast([...past.slice(-PAST), parts]);
    setParts(next);
    // Said once for every short circuit, not again while it lasts.
    if (result.shorted.length === 0 && simulate(next, { closed }).shorted.length > 0) {
      api.announce(t(S.tooMuch));
      void api.say(spoken(S.tooMuch));
    }
  };
  const move = (pieceId: string, cell: Cell | null) => {
    if (!cell) {
      setChosen(null);
      return change(parts.filter(({ id }) => id !== pieceId));
    }
    const isNew = pieceId.startsWith(NEW);
    const part = isNew ? { id: `part${(ids.current += 1)}`, kind: pieceId.slice(NEW.length) as Kind, rot: 0 as const } : parts.find(({ id }) => id === pieceId)!;
    setChosen(part.id);
    change(put(parts, part, cell, board!));
  };
  const rotate = (part: Placed) => {
    if (!isActive) return;
    setChosen(part.id);
    api.sfx('turn');
    change(turn(parts, part.id));
  };
  const tap = (part: Placed) => {
    if (!isActive) return;
    setChosen(part.id);
    if (!isSwitch(part.kind)) return rotate(part);
    api.sfx('flip');
    press(part);
    const isOn = !closed.includes(part.id);
    queueMicrotask(() => api.announce(labelOf(part, result, isOn ? [part.id] : [], { t, n })));
  };
  const finish = () => {
    if (!isActive) return;
    setDone(true);
    // The end of the game has a sound of its own.
    api.attempt({ question: 'made', correct: true, quiet: true });
    api.complete();
  };

  const plan = useMemo(
    () => (board && size.width > 0 ? planBench({ ...size, ...board, scale: env.scale, parts: round.parts.length, cases: 0, switches: 0, results: 0, tools: TOOLS }) : null),
    [size, board, env.scale, round.parts.length],
  );
  /** The one stud where something is missing, as an invitation. */
  const gap = board && round.start === 1 && past.length === 0 ? starterGap(parts) : null;
  /** Until something was built one thing on the shelf invites: a wire to go on with, or the battery of an empty board. */
  const wished = round.start === 3 ? 'battery' : 'wire';
  const inviting = past.length > 0 || !isActive ? null : round.parts.includes(wished) ? wished : round.parts[0];
  return (
    <div ref={stage} className="ci-stage" data-calm={env.reducedMotion || undefined}>
      {plan && board && (
        <Bench
          env={env} api={api} plan={plan} {...board}
          parts={parts} result={result} closed={closed}
          isActive={isActive} isLoose={() => true} isTurnable={() => false}
          places={null} shelf={round.parts.map((kind) => ({ id: `${NEW}${kind}`, part: { kind, rot: 0 as const }, isCopy: true, look: kind === inviting ? ('hint' as const) : undefined }))}
          chosen={chosen} glowing={gap ? [gap] : []}
          onTap={tap} onTurn={rotate} onMove={move}
          tools={
            plan.tools && (
              <Tools
                box={plan.tools} part={isActive ? parts.find(({ id }) => id === chosen) : undefined}
                onTurn={rotate} onAway={({ id }) => move(id, null)}
                canUndo={past.length > 0 && isActive}
                onUndo={() => {
                  if (!isActive || past.length === 0) return;
                  setParts(past.at(-1)!);
                  setPast(past.slice(0, -1));
                }}
                onDone={finish}
              />
            )
          }
        />
      )}
    </div>
  );
}

/** Between the two ends of the starter that still look for each other. */
function starterGap(parts: readonly Placed[]): Cell | null {
  const battery = parts.find(({ kind }) => kind === 'battery');
  const gap = battery && { x: battery.x + 1, y: battery.y };
  return gap && !at(parts, gap) ? gap : null;
}
