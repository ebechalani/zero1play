import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { DragArea, DragPiece, useEnding, useLater, useMarks, useShownSteps, useStageSize, type Drop, type StageProps } from '@zero1/engine-sdk';
import { walkWithArrows } from '@zero1/engine-sdk/layout/arrows.ts';
import { useLocale } from '@zero1/i18n';
import { Ball, Gap, Halo, Name } from './beads.tsx';
import { Cord, Repetitions } from './Cord.tsx';
import { shapeString } from './layout.ts';
import type { PatternConfig, PatternRound } from './logic.ts';
import './pattern.css';
import { enter, fly, hop } from './moves.ts';
import { EDGE, planStage } from './plan.ts';
import { useSong, useTones } from './song.ts';
import { S } from './strings.ts';
import { Tray } from './Tray.tsx';
import { useLetters } from './words.ts';

/** Milliseconds. A second tap on the same bead that comes this soon is an accident, unless the bead fits again. */
const ECHO = 400;
/** Milliseconds from ring to ring when the answer is shown: a bead flies, and its name is said. */
const RING_TIME = 1400;
/** Milliseconds: the friend speaks first when somebody asks for help. */
const AFTER_FRIEND = 800;

const placeOf = (index: number) => `gap-${index}`;

/** The glow is about one ring. When that is full, everybody thinks again. */
function useHint(hint: number, count: number): number {
  const [asked, setAsked] = useState({ hint, count });
  if (asked.hint !== hint) setAsked({ hint, count });
  return asked.count === count ? asked.hint : 0;
}

export function Stage({ round: { type, cells, gaps, choiceIds }, env, api }: StageProps<PatternConfig, PatternRound>) {
  const { t, n, listOf, spoken } = useLocale();
  const table = useRef<HTMLDivElement>(null);
  const string = useRef<HTMLOListElement>(null);
  const size = useStageSize(table);
  const marks = useMarks(env.speed);
  const playTone = useTones(cells);
  const [filled, setFilled] = useState<readonly number[]>([]);
  const [wanted, setWanted] = useState(gaps[0]);
  /** When the choices were touched. The event knows it better than the clock, because on a slow computer it has to wait for its turn. */
  const touchedAt = useRef(0);
  const remember = ({ timeStamp }: SyntheticEvent) => void (touchedAt.current = timeStamp);
  const lastTaken = useRef({ id: '', at: -Infinity, isEcho: false });

  const empty = gaps.filter((index) => !filled.includes(index));
  /** The answer: the beads fly into their rings by themselves, one after the other. */
  const shown = useShownSteps(empty.length, RING_TIME, env);
  const open = empty.slice(shown);
  const shownLast = shown > 0 ? empty[shown - 1] : null;
  const waiting = open.includes(wanted) ? wanted : (open.find((index) => index > wanted) ?? open[0]);
  const isWhole = open.length === 0;
  const mayPlay = !env.paused && !env.reveal && !isWhole;
  const glow = useHint(env.reveal ? 0 : env.hint, filled.length);
  const nameOf = (id: string) => t(env.resource(id)?.name);
  const sayName = (id: string) => {
    const resource = env.resource(id);
    if (resource) void api.sayResource(resource);
  };

  /* ---------- Playing ---------- */

  const take = (id: string) => {
    const { id: before, at } = lastTaken.current;
    const isEcho = id === before && touchedAt.current - at < ECHO && cells[waiting] !== id;
    lastTaken.current = { id, at: touchedAt.current, isEcho };
    if (!isEcho) sayName(id);
  };
  /** One tap is enough: the bead belongs into the ring that is waiting. */
  const placeFor = () => (waiting === undefined || lastTaken.current.isEcho ? null : placeOf(waiting));
  const drop = ({ pieceId, targetId, target }: Drop) => {
    const index = open.find((index) => placeOf(index) === targetId)!;
    const name = nameOf(pieceId);
    const correct = cells[index] === pieceId;
    api.attempt({ question: targetId, correct, resourceId: cells[index] });
    // Whoever tries a ring wants to fill it.
    setWanted(index);
    if (!correct) {
      api.announce(t(S.lookAgain, { name }));
      return false;
    }
    api.sparkle(target);
    marks.flash(targetId, 'correct');
    setFilled([...filled, index]);
    const isLast = open.length === 1;
    api.announce(`${t(S.fits, { n: n(index + 1), name })}${isLast ? ` ${t(S.whole)}` : ''}`);
  };
  const choose = (index: number) => {
    if (!mayPlay) return;
    setWanted(index);
    api.announce(t(S.waits, { n: n(index + 1) }));
  };
  const touch = (index: number) => {
    if (!mayPlay) return;
    sing(index);
    sayName(cells[index]);
  };

  /* ---------- The pattern comes alive ---------- */

  const sing = (index: number) => {
    playTone(cells[index]);
    hop(string.current?.querySelector(`[data-bead="${index}"]`), env);
  };
  const [hasSung, setSung] = useState(false);
  useSong(isWhole, { count: cells.length, unit: type.length, env }, sing, () => setSung(true));
  useEnding(isWhole, hasSung, env, api);

  const flyTo = useEffectEvent((index: number) => {
    fly(table.current!.querySelector(`[data-choice] [data-piece="${cells[index]}"]`), string.current!.querySelector(`[data-bead="${index}"] .pattern-setting`), env);
    sayName(cells[index]);
  });
  useLayoutEffect(() => {
    if (shownLast !== null) flyTo(shownLast);
  }, [shownLast]);

  /** What the bands and the glow show, for those who listen. */
  const { later } = useLater(env.held);
  const unit = cells.slice(0, type.length);
  const tellRule = useEffectEvent(() => {
    api.announce(t(S.repeats, { names: listOf(unit.map(nameOf)) }));
    if (!env.reveal) void api.say(spoken(S.repeats, { names: listOf(unit.map((id) => spoken(env.resource(id)?.name))) }));
  });
  const tellNext = useEffectEvent(() => {
    if (waiting !== undefined) api.announce(t(S.waitsFor, { n: n(waiting + 1), name: nameOf(cells[waiting]) }));
  });
  const sayNext = useEffectEvent(() => {
    if (waiting !== undefined && glow > 1) sayName(cells[waiting]);
  });
  useEffect(() => {
    if (env.reveal || env.hint === 1) tellRule();
    else if (env.hint > 1) {
      tellNext();
      return later(sayNext, AFTER_FRIEND);
    }
  }, [env.hint, env.reveal, later]);

  /* ---------- Room for everything ---------- */

  useLetters();
  const plan = size.width > 0 ? planStage(size, { onString: cells.map(nameOf), onChoices: choiceIds.map(nameOf) }, env) : null;
  const shape = plan && shapeString({ ...plan, cells: cells.length, isRtl: env.dir === 'rtl' });

  const isReady = shape !== null;
  const begin = useEffectEvent(() => enter(table.current!, env));
  useLayoutEffect(() => {
    if (isReady) begin();
  }, [isReady]);

  return (
    // What a `DragArea` announces is meant for two steps. This game has its own words for one.
    <DragArea env={{ ...env, paused: !mayPlay }} api={{ sfx: api.sfx, announce: () => {} }} onPick={take} onDrop={drop} placeFor={placeFor} help={t(S.howTo)} className="pattern-stage">
      <div ref={table} className="pattern-table" style={{ padding: EDGE, gap: plan?.gap }}>
        {plan && shape && (
          <>
            <div className="pattern-string" style={{ '--piece-w': `${plan.bead}px`, '--bead': `${plan.bead}px`, width: shape.width, height: shape.height } as CSSProperties}>
              {(env.hint > 0 || env.reveal) && <Repetitions shape={shape} bead={plan.bead} unit={type.length} />}
              {gaps.map((index) => (
                <Halo key={index} id={placeOf(index)} index={index} isWaiting={index === waiting} {...shape.spots[index]} />
              ))}
              <Cord shape={shape} bead={plan.bead} />
              <ol ref={string} role="list" aria-label={t(S.row)} onKeyDown={walkWithArrows}>
                {cells.map((id, index) => {
                  const { x, y } = shape.spots[index];
                  const isGap = gaps.includes(index);
                  const isFilled = isGap && !open.includes(index);
                  const label = t(S.bead, { n: n(index + 1), name: nameOf(id) });
                  return (
                    <li key={index} data-bead={index} style={{ left: x, top: y }}>
                      {isGap ? (
                        <Gap id={placeOf(index)} position={index + 1} isWaiting={index === waiting} onChoose={() => choose(index)}>
                          {isFilled && (
                            <div className="pattern-setting" onClick={() => touch(index)}>
                              <DragPiece id={`bead-${index}`} label={label} disabled>
                                <Ball resource={env.resource(id)} state={marks.of(placeOf(index))} />
                              </DragPiece>
                            </div>
                          )}
                        </Gap>
                      ) : (
                        <button type="button" tabIndex={-1} className="pattern-bead" aria-label={label} onClick={() => touch(index)}>
                          <Ball resource={env.resource(id)} />
                        </button>
                      )}
                      <span className="pattern-light" data-light />
                      {plan.words && plan.words.cell > 0 && (!isGap || isFilled) && <Name letters={plan.words.letters}>{nameOf(id)}</Name>}
                    </li>
                  );
                })}
              </ol>
            </div>
            <Tray ids={choiceIds} plan={plan} resource={env.resource} glowing={glow > 1 ? cells[waiting] : undefined} isDone={env.reveal && isWhole} onTouch={remember} />
          </>
        )}
      </div>
    </DragArea>
  );
}
