import { useMemo, useRef, type CSSProperties } from 'react';
import { createRng } from '@zero1/core';
import { FitPieces, NumberTile, UNKNOWN, useChoices, usePress, useStageSize, type StageApi, type StageEnv, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ArrowPicture, Board } from './Board.tsx';
import { Controls } from './Controls.tsx';
import { buttonsOf, planTarget } from './layout.ts';
import type { ReachConfig } from './logic.ts';
import './reach.css';
import { totalsNear, type TargetRound } from './rings.ts';
import { S } from './strings.ts';
import { PAINTS } from './table.ts';
import './target.css';
import { useThrowing } from './useThrowing.ts';

/** Arrows fly to a target, and the rings they hit are added up. */
export function Target({ round, env, api }: StageProps<ReachConfig, TargetRound>) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const { rings, arrows, goal, way, seed } = round;
  const { shots, found, values, total, note, nudge, isOff, isDone, isEmpty, isAsking, mayPlay, hintedRing, hintedShot, ...play } = useThrowing(round, env, api);
  const rows = way === 'two' ? 2 : 1;
  const plan = size.width > 0 ? planTarget(size, { arrows, rows, scale: env.scale }) : null;
  const isAdding = goal === null;
  const isShown = isAdding && isEmpty && (env.reveal || isDone);

  return (
    <div
      ref={box}
      className="rc-table rc-target"
      data-shape={plan?.shape}
      data-still={env.reducedMotion || undefined}
      style={{ '--z1-speed': env.speed, ...(plan && { '--gap': `${plan.gap}px`, '--board': `${plan.board}px`, '--slot': `${plan.slot}px`, '--panel': `${plan.panel}px`, '--quiver': `${plan.quiver}px` }) } as CSSProperties}
    >
      {plan && (
        <>
          <div className="rc-stand" data-waits={(mayPlay && !isEmpty) || undefined}>
            <Board rings={rings} shots={isDone && !isAdding ? (found.at(-1) ?? shots) : shots} hinted={hintedRing} onThrow={play.shoot} />
          </div>
          <div className="rc-panel">
            <div className="rc-sums">
              {Array.from({ length: rows }, (_, row) => {
                const isFound = row < found.length;
                const isNow = row === found.length;
                const ringValues = isFound ? found[row].map(({ ring }) => rings[ring]) : isNow ? values : [];
                return (
                  <ol key={row} className="rc-sum" dir="ltr" aria-label={t(S.sum)} data-state={isFound ? 'found' : isNow ? (isOff ? 'off' : 'now') : 'later'}>
                    {Array.from({ length: arrows }, (_, i) => (
                      <li key={i}>
                        {i > 0 && <i>+</i>}
                        {ringValues[i] === undefined ? (
                          <span className="rc-slot" data-next={(isNow && i === ringValues.length && mayPlay) || undefined} />
                        ) : (
                          <Hit key={ringValues[i] * 100 + i} value={ringValues[i]} index={i} isFixed={isFound || !mayPlay} glows={isNow && hintedShot === i} onPress={() => play.takeBack(i)} />
                        )}
                      </li>
                    ))}
                    <li>
                      <i>=</i>
                      <b className="rc-goal" data-open={(isAdding && !isShown) || undefined}>{isAdding ? (isShown ? n(total) : t(UNKNOWN)) : n(goal)}</b>
                    </li>
                  </ol>
                );
              })}
            </div>
            <div className="rc-below">
              {note !== null && <p><span key={note} className="rc-note">{note}</span></p>}
              {isAsking ? (
                <Totals key={values.join()} total={total} rings={rings} seed={seed} env={env} api={api} onRight={play.solve} />
              ) : (
                <div key={nudge} className="rc-quiver" data-nudged={nudge > 0 || undefined} data-hidden={note !== null || undefined} aria-hidden dir="ltr" style={{ '--count': arrows } as CSSProperties}>
                  {Array.from({ length: arrows }, (_, i) => (
                    <span key={i} data-gone={i < shots.length || isDone || undefined} data-next={(i === shots.length && mayPlay) || undefined}><ArrowPicture index={i} /></span>
                  ))}
                </div>
              )}
            </div>
            <Controls size={buttonsOf(size)} api={api} isPaused={!mayPlay} canGoBack={shots.length > 0} glows={isOff} onBack={() => play.takeBack(shots.length - 1)} onAgain={play.goToStart} />
          </div>
        </>
      )}
    </div>
  );
}

/** What an arrow has hit. Whoever taps it takes this arrow back. */
function Hit({ value, index, isFixed, glows, onPress }: { value: number; index: number; isFixed: boolean; glows: boolean; onPress(): void }) {
  const { t, n } = useLocale();
  const press = usePress<HTMLButtonElement>(onPress);
  const paint = PAINTS[index % PAINTS.length];
  if (isFixed) return <span className="rc-slot rc-hit z1-paint" data-paint={paint}><b>{n(value)}</b></span>;
  return (
    <button type="button" className="rc-slot rc-hit z1-paint" data-paint={paint} data-glow={glows || undefined} aria-label={t(S.takeBack, { n: n(value) })} {...press}>
      <b>{n(value)}</b>
    </button>
  );
}

interface TotalsProps {
  total: number;
  rings: readonly number[];
  seed: number;
  env: StageEnv;
  api: StageApi;
  onRight(): void;
}
/** How many points altogether? */
function Totals({ total, rings, seed, env, api, onRight }: TotalsProps) {
  const { t, n } = useLocale();
  const numbers = useMemo(() => totalsNear(createRng(seed + total), total, rings), [seed, total, rings]);
  const choices = useChoices({ env, api, ids: numbers.map(String), answerId: String(total), question: 'sum', onRight });
  return (
    <div className="rc-totals" role="group" aria-label={t(S.howMuch)}>
      <FitPieces count={3} cols={3} gap={14} max={150}>
        {numbers.map((value) => (
          <NumberTile key={value} value={value} label={n(value)} state={choices.stateOf(String(value))} onPress={(tile) => choices.choose(String(value), tile)} />
        ))}
      </FitPieces>
    </div>
  );
}

