import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { DragArea, DragPiece, DropTarget, PieceGap, useEnding, useStageSize, useTargetView, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { DoorDrawing, DoorPaints } from './DoorDrawing.tsx';
import { Paints } from './Paints.tsx';
import { fill, isSameTable, run, settings, shines, ways, type Gate } from './gates.ts';
import type { CircuitConfig, GatesRound } from './logic.ts';
import { planGates, planMachine } from './machine.ts';
import { MachineView } from './MachineView.tsx';
import { DOORS, PARTS, S } from './strings.ts';
import { TableView, type TableRow } from './TableView.tsx';

const GAP = 'gap';
/** Milliseconds: a row of the table is shown, and a door that does not fit stays for a look. */
const SHOW = 850;
const LOOK = 2000;

const same = (a: readonly (boolean | null)[], b: readonly boolean[]) => a.every((value, i) => value === b[i]);

/** Doors that open for some signals and not for others. Every touch of a switch shows at once what it does. */
export function Gates({ round, env, api }: StageProps<CircuitConfig, GatesRound>) {
  const { nodes, gap, choices, ask } = round;
  const { t, n, spoken } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);

  const [switches, setSwitches] = useState<readonly boolean[]>(round.start);
  /** The ways that were found, in the order of the table. */
  const [found, setFound] = useState<readonly number[]>([]);
  const [door, setDoor] = useState<Gate | null>(null);
  /** This door hangs in the gap for a moment, although it does not fit. */
  const [trying, setTrying] = useState<Gate | null>(null);
  /** Which row the machine shows when everything is right, one after the other. */
  const [showing, setShowing] = useState(0);
  const flips = useRef(0);
  /** Until the first touch one switch invites. */
  const [isTouched, setTouched] = useState(false);

  const all = useMemo(() => settings(round.switches), [round]);
  const goals = useMemo(() => ways(nodes, round.switches), [nodes, round]);
  const isRight = ask === 'door' ? door !== null : found.length === goals.length;
  const isShowing = isRight || env.reveal;
  /** What the machine goes through in the end. */
  const show = ask === 'door' ? all : goals;
  useEnding(isRight, ask === 'switches' || showing >= show.length, env, api);
  const isActive = !env.paused && !env.reveal && !isRight && trying === null;

  const hung = env.reveal || gap === null ? (gap === null ? null : nodes[gap].gate) : (door ?? trying);
  const hanging = gap === null || !hung ? nodes : fill(nodes, [gap], [hung]);
  const shown = isShowing && (ask === 'door' || env.reveal) ? show[showing % show.length] : null;
  const odd = trying && gap !== null ? all.find((setting) => shines(fill(nodes, [gap], [trying]), setting) !== shines(nodes, setting)) : null;
  const now = shown ?? odd ?? switches;
  const open = run(hanging, now, gap !== null && !hung ? gap : null);
  const isLit = open.at(-1)!;

  /* ---------- Sounds and words ---------- */

  const isTold = useRef(false);
  const begin = useEffectEvent(() => {
    if (isTold.current) return;
    isTold.current = true;
    void api.say(spoken(ask === 'door' ? S.door : S.switches));
  });
  useEffect(() => begin(), []);
  const chime = useEffectEvent(() => api.note(76, { instrument: 'harp', seconds: 0.5, volume: 0.6 }));
  useEffect(() => {
    if (isLit) chime();
  }, [isLit]);

  /* ---------- Moves ---------- */

  const flip = (index: number) => {
    if (!isActive) return;
    const next = switches.map((isOn, i) => (i === index ? !isOn : isOn));
    setSwitches(next);
    setTouched(true);
    api.sfx('flip');
    const lights = gap === null && shines(nodes, next);
    const name = t(S.state, { part: t(S.marked, { part: t(PARTS.switch), mark: n(index + 1) }), state: t(next[index] ? S.on : S.off) });
    api.announce(`${name}. ${t(S.state, { part: t(PARTS.lamp), state: t(lights ? S.bright : S.dark) })}`);
    if (ask !== 'switches') return;
    const way = lights ? goals.findIndex((goal) => same(goal, next)) : -1;
    if (way >= 0 && !found.includes(way)) {
      flips.current = 0;
      setFound([...found, way].sort());
      api.sparkle(lamp.current);
      api.attempt({ question: `way ${found.length + 1}`, correct: true });
      queueMicrotask(() => api.announce(t(S.found, { count: n(found.length + 1), all: n(goals.length) })));
      return;
    }
    // Whoever has seen every setting and still finds nothing new gets a friendly nudge, once.
    flips.current += 1;
    if (flips.current === 2 ** round.switches + 3) api.attempt({ question: `way ${found.length + 1}`, correct: false });
  };
  const hang = (gate: Gate) => {
    const correct = isSameTable(fill(nodes, [gap!], [gate]), nodes, round.switches);
    api.attempt({ question: 'door', correct });
    if (!correct) return setTrying(gate);
    setDoor(gate);
    api.sparkle(lamp.current);
  };
  useEffect(() => {
    if (trying === null) return;
    const timer = setTimeout(() => setTrying(null), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [trying, env.speed]);
  useEffect(() => {
    if (!isShowing || (!env.reveal && (env.paused || showing >= show.length))) return;
    const timer = setTimeout(() => setShowing(showing + 1), (env.reveal ? 2 * SHOW : SHOW) / env.speed);
    return () => clearTimeout(timer);
  }, [isShowing, showing, show.length, env.paused, env.reveal, env.speed]);

  /* ---------- Help ---------- */

  const hint = isShowing ? 0 : env.hint;
  const next = ask === 'switches' && hint > 0 ? goals.findIndex((_, i) => !found.includes(i)) : -1;
  const wanted = hint > 1 && next >= 0 ? goals[next].flatMap((isOn, i) => (isOn === switches[i] ? [] : i)) : [];
  const right = gap === null ? null : nodes[gap].gate;
  const other = choices.find((gate) => gate !== right);
  const aside = hint > 0 && choices.length > 2 ? other : undefined;
  /** Of two doors none is put aside. The first hint shows the row of the table that tells them apart. */
  const clue = hint > 0 && gap !== null && choices.length === 2 && other ? all.find((setting) => shines(fill(nodes, [gap], [other]), setting) !== shines(nodes, setting)) : undefined;

  const rows: TableRow[] =
    ask === 'door'
      ? all.map((setting) => ({ switches: setting, isLit: shines(nodes, setting), look: odd === setting ? 'odd' : same(setting, now) ? 'now' : undefined, isClue: setting === clue }))
      : goals.map((goal, i) => {
          const isKnown = found.includes(i) || env.reveal;
          // The first hint tells one switch of the next way, the second one all of them.
          const known = goal.map((isOn, k) => (isKnown || (i === next && (hint > 1 || k === goal.length - 1)) ? isOn : null));
          return { switches: known, isLit: true, look: isKnown ? (same(goal, now) ? 'now' : 'found') : undefined };
        });

  const machine = useMemo(() => planMachine(nodes, round.switches), [nodes, round]);
  const plan = useMemo(
    () => (size.width === 0 ? null : planGates({ ...size, zoom: env.scale, machine, rows: ask === 'door' ? all.length : goals.length, switches: round.switches, choices: choices.length })),
    [size, env.scale, machine, ask, all, goals, round, choices.length],
  );
  return (
    <div ref={stage} className="ci-stage" data-calm={env.reducedMotion || undefined}>
      {plan && (
        <DragArea
          env={{ ...env, paused: !isActive }}
          api={api}
          help={t(S.help)}
          placeFor={() => GAP}
          onDrop={({ pieceId }) => hang(pieceId as Gate)}
        >
          <Paints />
          <DoorPaints />
          {/* Signals run from left to right in every language. */}
          <div className="ci-table" dir="ltr">
            <MachineView
              machine={machine} plan={plan} nodes={nodes} gap={gap} switches={now} open={open} wanted={wanted} invites={ask === 'switches' && !isTouched && isActive && wanted.length === 0}
              isActive={isActive} onSwitch={flip} lampRef={lamp}
              place={
                <DropTarget id={GAP} label={t(S.gap)} accepts={hung === null} className="ci-gap">
                  <DoorDrawing gate={null} />
                  <Frame isEmpty={hung === null} />
                  {hung && (
                    <DragPiece id={hung} label={t(S.gate, { name: t(DOORS[hung]) })} disabled>
                      <span className="ci-hung" data-odd={trying !== null || undefined}>
                        <DoorDrawing gate={hung} isOpen={open[gap!]} signals={nodes[gap!].from.map((source) => ('switch' in source ? now[source.switch] : open[source.door]))} />
                      </span>
                    </DragPiece>
                  )}
                </DropTarget>
              }
            />
            <TableView rows={rows} count={round.switches} box={plan.table} label={t(S.table)} />
            {plan.tray && (
              <div className="ci-doors" role="group" aria-label={t(S.shelf)} style={{ left: plan.tray.x, top: plan.tray.y, width: plan.tray.width, height: plan.tray.height, '--piece-w': `${plan.tray.door}px`, '--piece-h': `${(plan.tray.door * 200) / 130}px` } as CSSProperties}>
                <i className="z1-stage-tray ci-tray" />
                {choices.map((gate) =>
                  gate === hung ? (
                    <PieceGap key={gate} />
                  ) : (
                    <DragPiece key={gate} id={gate} label={t(S.gate, { name: t(DOORS[gate]) })} disabled={gate === aside || env.reveal || isRight}>
                      <span className="ci-choice" data-look={gate === aside ? 'aside' : hint > 1 && gate === right ? 'hint' : undefined}>
                        <DoorDrawing gate={gate} />
                      </span>
                    </DragPiece>
                  ),
                )}
              </div>
            )}
          </div>
        </DragArea>
      )}
    </div>
  );
}

const Frame = ({ isEmpty }: { isEmpty: boolean }) => {
  const view = useTargetView(GAP);
  return <i className="ci-ring" data-glow={(isEmpty && view !== 'over') || undefined} data-over={view === 'over' || undefined} />;
};
