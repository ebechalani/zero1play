import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { heard, NumberPad, PadStage, showPace, useEnding, useKeys, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './columns.css';
import { isThere, lanesOf, towersOf } from './lanes.ts';
import type { ColumnsConfig, ColumnsRound } from './logic.ts';
import { Mat } from './Mat.tsx';
import { Paper } from './Paper.tsx';
import { paperSize, pitchOf, planRoom } from './room.ts';
import { S } from './strings.ts';
import { freeCells, lengthOf, resultOf, signsOf, stepsOf, thoughtOf, type Thought } from './sum.ts';
import { ThoughtNote } from './Thought.tsx';
import { useDragDigit } from './useDragDigit.ts';

/** Milliseconds from one digit of the solution to the next, and how long a digit that does not fit can be seen. */
const BEAT = 520;
const MOMENT = 900;

export function Stage({ round, env, api }: StageProps<ColumnsConfig, ColumnsRound>) {
  const { mode, numbers, way, guided } = round;
  const { spoken, n, lang } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const room = useStageSize(table);

  const steps = useMemo(() => stepsOf(round, way), [round, way]);
  const cells = useMemo(() => (guided ? steps : freeCells(round, way)), [round, way, guided, steps]);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  /** Towers and tens that were touched before their digit was written. */
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const [tried, setTried] = useState<{ id: string; value: number } | null>(null);
  const [help, setHelp] = useState<{ column: number; isSolved: boolean } | null>(null);
  const [isHeard, setHeard] = useState(false);

  const next = cells.find(({ id, needed }) => needed && !done.has(id)) ?? null;
  const isDone = next === null;
  const isPaused = env.paused || env.reveal || isDone;
  const isOpen = (cell: (typeof cells)[number]) => !isPaused && !done.has(cell.id) && (!guided || cell.column === next?.column);
  const chosen = cells.find((cell) => cell.id === picked && !done.has(cell.id) && (!guided || cell.column === next?.column)) ?? next;
  useEnding(isDone && !env.reveal, isHeard, env, api);

  const sentence = (thought: Pick<Thought, 'sign' | 'parts'>, total?: number) => {
    const signs = signsOf(thought);
    const words = thought.parts.flatMap((part, i) => [...(signs[i] ? [spoken(S[signs[i]])] : []), n(part)]);
    return [...words, ...(total === undefined ? [] : [spoken(S.equals), n(total)])].join(' ');
  };

  /** Puts a digit into a cell. False when it does not belong there. */
  const write = (digit: string, cellId?: string): void | false => {
    if (isPaused || !chosen || !/^\d$/.test(digit)) return;
    const value = Number(digit);
    let target = cells.find(({ id }) => id === (cellId ?? chosen.id))!;
    // Whoever writes 12 begins with the 1. It belongs to this column, so it finds its place.
    if (guided && cellId === undefined && target.value !== value) target = cells.find((cell) => mode !== 'minus' && isOpen(cell) && cell.value === value) ?? target;
    // Every digit below the line is a question. What is written above belongs to the one of its column.
    const question = target.kind === 'result' ? target.id : `result-${Math.min(target.column, lengthOf(resultOf(round)) - 1)}`;
    if (target.value !== value) {
      if (target.needed) api.attempt({ question, correct: false });
      else api.sfx('bump');
      setTried({ id: target.id, value });
      return false;
    }
    const after = new Set(done).add(target.id);
    setDone(after);
    setPicked(null);
    setTried(null);
    api.announce(n(value));
    if (target.kind !== 'result') return api.sfx(target.kind === 'over' ? 'flip' : 'pick');
    api.attempt({ question, correct: true });
    if (!cells.every(({ id, needed }) => !needed || after.has(id))) return;
    api.sparkle(table.current?.querySelector('.cs-paper .cs-line') ?? null);
    void heard(api.say(sentence({ sign: mode, parts: numbers }, resultOf(round))), env.speed).then(() => setHeard(true));
  };
  useKeys({ lang, paused: isPaused, signs: 'digits', onSign: (sign) => write(sign) });
  const drag = useDragDigit(root, ghost, isPaused, (digit, cell) => void write(digit, cell));

  useEffect(() => {
    if (!tried) return;
    const timer = setTimeout(() => setTried(null), MOMENT / env.speed);
    return () => clearTimeout(timer);
  }, [tried, env.speed]);

  // Each hint is for the column that is being worked on when it is given.
  const giveHint = useEffectEvent((hint: number) => {
    if (!chosen || !next) return;
    // Nothing belongs into some places for notes. Help is then for the next digit that is needed.
    const isIdle = !chosen.needed && !steps.some(({ id }) => id === chosen.id);
    const about = isIdle ? next : chosen;
    if (isIdle) setPicked(null);
    setHelp({ column: about.column, isSolved: hint > 1 });
    if (about.kind === 'result' || about.kind === 'carry') void api.say(sentence(thoughtOf(round, way, about)));
  });
  useEffect(() => {
    if (env.hint > 0) giveHint(env.hint);
  }, [env.hint]);

  const reveal = useEffectEvent(() => {
    const [step] = steps.filter(({ id }) => !done.has(id));
    if (step) setDone(new Set(env.reducedMotion ? steps.map(({ id }) => id) : done).add(step.id));
  });
  useEffect(() => {
    if (!env.reveal) return;
    reveal();
    const timer = setInterval(reveal, showPace(steps.length, BEAT / env.speed));
    return () => clearInterval(timer);
  }, [env.reveal, env.speed, steps]);

  const isHinting = help !== null && chosen?.column === help.column;
  const hasBlocks = round.blocks || help !== null;
  const active = chosen?.column ?? null;
  const hasNotes = way === 'regroup' || mode !== 'minus' ? steps.some(({ kind }) => kind === 'carry' || kind === 'over') || !guided : false;
  const hasTens = steps.some(({ kind }) => kind === 'ten') || !guided;
  const paper = paperSize(Math.max(...numbers.map(lengthOf), lengthOf(resultOf(round))), numbers.length, hasNotes, pitchOf(round, way, hasTens));
  const towers = useMemo(() => (hasBlocks ? towersOf(round, way) : null), [hasBlocks, round, way]);
  const strip = help ? Math.min(76, Math.max(38, room.height * 0.15)) : 0;
  const { cell, cube, places, isStacked } = planRoom({ width: room.width, height: room.height - strip - (strip && 6) }, paper, towers, active ?? 0);
  // Children who work alone may calculate without notes. The blocks do what happens in their heads.
  const unwritten = guided ? [] : steps.filter(({ kind, column }) => kind !== 'result' && kind !== 'carry' && (column === active || done.has(`result-${column}`))).map(({ id }) => id);
  const lanes = lanesOf(round, way, new Set([...done, ...opened, ...unwritten]), active);

  /** What happens to the blocks when the note of this column is written. It can be touched, too. */
  const mark = guided ? (steps.find(({ id, column, kind, place }) => column === active && !done.has(id) && !opened.has(id) && (kind === 'over' || kind === 'carry' || kind === 'ten' || (kind === 'result' && place > column))) ?? null) : null;
  const giver = mark?.kind === 'over' ? (lanes[mark.place].groups[0].filter(isThere).filter(({ tone }, _, all) => tone === 'one' || all.every((block) => block.tone !== 'one')).at(-1)?.id ?? null) : null;
  const loose = mark && !isPaused ? { place: mark.kind === 'over' ? mark.place : mark.column, id: mark.kind === 'ten' ? '' : giver } : null;
  const touch = (place: number) => {
    if (isPaused) return;
    if (mark && loose?.place === place) {
      setOpened(new Set(opened).add(mark.id));
      return api.sfx('whoosh');
    }
    api.sfx('count');
    void api.say(n(lanes[place].groups[0].filter(isThere).length));
  };

  return (
    <div ref={root} className="cs-root">
      <PadStage
        kind="numbers"
        pad={<NumberPad paused={isPaused} glow={isHinting && help.isSolved ? String(chosen.value) : undefined} onKey={(digit) => write(digit)} />}
      >
        <div ref={table} className="cs-table" data-done={isDone || undefined} style={{ '--c': `${cell}px`, '--u': `${cube}px` } as CSSProperties}>
          {room.width > 0 && (
            <>
              <div className="cs-row" data-stacked={isStacked || undefined}>
                {towers && <Mat lanes={lanes} towers={towers} places={places} active={active} loose={loose} onPress={touch} />}
                <Paper
                  sum={round} way={way} cells={cells.filter(({ id, needed, column, kind }) => !needed || kind === 'result' || done.has(id) || column === active)}
                  done={done} chosen={isPaused && !env.paused ? null : chosen} isOpen={isOpen} tried={tried} hasNotes={hasNotes} hasTens={hasTens} isColourful={hasBlocks} isHinting={isHinting}
                  onChoose={(id) => {
                    const wanted = cells.find((one) => one.id === id)!;
                    if (isOpen(wanted)) {
                      if (id !== chosen?.id) api.sfx('tap');
                      setPicked(id);
                    }
                  }}
                />
              </div>
              {help && <div className="cs-strip" style={{ height: strip }}>{isHinting && <ThoughtNote thought={thoughtOf(round, way, chosen)} isSolved={help.isSolved} />}</div>}
            </>
          )}
        </div>
      </PadStage>
      <span ref={ghost} className="cs-ghost" data-shown={drag ? '' : undefined} data-over={drag?.over ? '' : undefined} aria-hidden="true">{drag && n(Number(drag.digit))}</span>
    </div>
  );
}
