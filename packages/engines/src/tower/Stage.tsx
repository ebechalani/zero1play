import { Fragment, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Caption, heard, useEnding, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { planTable, shareOf } from './layout.ts';
import type { TowerConfig, TowerRound } from './logic.ts';
import { RingArt, RingGhost, type Mood } from './Ring.tsx';
import { fewFor } from './rules.ts';
import { hoverAt, restAt } from './routes.ts';
import { FEWEST, MOVES, RIDDLE, RING_NAMES, S } from './strings.ts';
import { Aim, Board, Model, Poles } from './Table.tsx';
import './tower.css';
import { useHand } from './useHand.ts';
import { useTower } from './useTower.ts';

export function Stage({ round, roundIndex, env, api }: StageProps<TowerConfig, TowerRound>) {
  const { t, tn, n, listOf, lang, spokenCount } = useLocale();
  const { goal, home, best } = round;
  const isMoving = home !== null;
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const plan = useMemo(() => (width > 0 ? planTable({ width, height }, goal.length, !isMoving, env.scale) : null), [width, height, goal, isMoving, env.scale]);
  const shapes = useMemo(
    () => new Map(plan ? goal.map((ring, place) => [ring, { ...plan.ring, width: plan.ring.width * shareOf(place, goal.length, isMoving) }]) : []),
    [plan, goal, isMoving],
  );

  /* ---------- The end ---------- */

  const [solvedWith, setSolvedWith] = useState<number | null>(null);
  const [isHeard, setHeard] = useState(false);
  /** The youngest, who only copy a tower, do not count. */
  const hasNumbers = isMoving || env.difficulty > 1;
  const lastWords = (moves: number) => (moves <= best ? ([FEWEST, moves] as const) : ([RIDDLE, best] as const));
  const onSolved = (moves: number) => {
    setSolvedWith(moves);
    // It stands, whatever a teacher allows: with how many moves is another question.
    api.markSolved();
    // The rings sing for it themselves.
    api.attempt({ question: 'tower', correct: true, quiet: true });
    api.mascot('happy', 1300);
    api.attempt({ question: 'few moves', correct: moves <= fewFor(best, env.difficulty), quiet: true });
  };
  const onCheered = (moves: number) => {
    if (!hasNumbers) return setHeard(true);
    const [phrase, count] = lastWords(moves);
    void heard(api.say(spokenCount(phrase, count)), env.speed).then(() => setHeard(true));
  };
  useEnding(solvedWith !== null, isHeard, env, api);

  /* ---------- The game ---------- */

  const tower = useTower({ round, plan, shapes, env, api, onSolved, onCheered });
  const { sticks, held, above, tip, glad, giggling, flights, isDone, moves } = tower;
  const nudge = (pole: number) => {
    api.sfx('bump');
    if (!env.reducedMotion) stage.current?.querySelectorAll('.tw-light')[pole]?.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 420 / env.speed });
  };
  const { onPole, onKeyDown } = useHand({ tower, plan, stage, env, nudge });

  const [tune, setTune] = useState(0);
  const singModel = usePress<HTMLButtonElement>(() => {
    if (env.paused) return;
    setTune(tune + 1);
    tower.sing(goal.length);
  });

  const colon = lang === 'fr' ? '\u00A0:' : ':';
  const labelOf = (pole: number) => {
    const name = t(pole === tower.wish ? S.flagged : S.pole, { n: n(pole + 1) });
    const rings = listOf(sticks[pole].map(tower.nameOf).reverse());
    return `${name}${colon} ${rings || t(S.empty)}`;
  };
  const moodOf = (ring: number): Mood => (isDone || giggling === ring || glad.rings.includes(ring) ? 'happy' : sticks.some((rings) => rings.at(-1) === ring) ? 'awake' : 'asleep');
  const inHand = held === null ? undefined : sticks[held].at(-1);
  const isWaiting = roundIndex === 0 && held === null;

  const ringViews = plan && (
    <>
      {goal.map((ring) => {
        const mark = tip?.ring === ring ? 'hint' : inHand === ring ? 'held' : isWaiting && tower.inviting.includes(ring) ? 'inviting' : undefined;
        const place = sticks.find((rings) => rings.includes(ring))!.indexOf(ring);
        return (
          <Fragment key={ring}>
            {(['back', 'front'] as const).map((part) => (
              <span key={part} ref={flights.hold(ring, part)} className="tw-ring" data-ring={part === 'front' ? ring : undefined}>
                <span className="tw-body" data-mark={mark} data-hop={isDone ? 'tune' : undefined} data-glad={!isDone && glad.rings.includes(ring) ? glad.count % 2 : undefined} style={{ '--place': place } as CSSProperties}>
                  {part === 'back' && mark === 'hint' && (
                    <span className="tw-halo">
                      <RingGhost shape={shapes.get(ring)!} />
                    </span>
                  )}
                  <RingArt ring={ring} shape={shapes.get(ring)!} part={part} mood={moodOf(ring)} />
                </span>
              </span>
            ))}
          </Fragment>
        );
      })}
    </>
  );

  const target = tip?.hasPlace ? tip.to : null;
  const ghostRing = inHand ?? (target === null ? undefined : tip!.ring);
  return (
    <div ref={stage} className="tw-stage" dir="ltr" data-calm={env.reducedMotion || undefined} style={{ '--speed': env.speed } as CSSProperties} role="group" aria-label={t(S.poles)} onKeyDown={onKeyDown}>
      <p className="sr-only" lang={lang}>{t(S.how)}</p>
      {plan && (
        <>
          <Board plan={plan} />
          {isMoving && <Aim plan={plan} pole={tower.wish} shapes={[...shapes.values()]} />}
          <Poles plan={plan} />
          {ghostRing !== undefined &&
            [0, 1, 2].map((pole) => {
              const kind = target === pole ? 'hint' : tower.allows(pole) ? (above === pole ? 'over' : 'free') : null;
              const { x, y } = restAt(plan, pole, sticks[pole].length);
              return (
                kind && (
                  <span key={pole} className="tw-ghost" data-kind={kind} style={{ transform: `translate(${x}px, ${y}px)` }}>
                    <RingGhost shape={shapes.get(ghostRing)!} />
                  </span>
                )
              );
            })}
          {ringViews}
          {tip?.hasPlace && <Way from={hoverAt(plan, tip.from)} to={hoverAt(plan, tip.to)} size={plan.stick} />}
          {plan.xs.map((x, pole) => (
            <button
              key={pole}
              type="button"
              className="tw-pole"
              aria-label={labelOf(pole)}
              aria-disabled={tower.isLocked || undefined}
              data-pole={pole}
              style={{ left: x - plan.col / 2, top: Math.max(0, plan.hover - plan.ring.step * 1.4), width: plan.col, height: plan.floor + plan.board.depth / 2 + plan.board.thick - Math.max(0, plan.hover - plan.ring.step * 1.4) }}
              {...onPole(pole)}
            >
              <i className="tw-light" />
            </button>
          ))}
          {plan.model && (
            <button type="button" className="tw-model" style={plan.model.box} aria-label={`${t(S.model)}${colon} ${listOf(goal.map((ring) => t(RING_NAMES[ring])))}`} {...singModel}>
              <Model plan={plan} goal={goal} glad={glad} tune={tune} />
            </button>
          )}
          <div className="tw-tools" data-row={plan.tools.isRow || undefined} style={{ left: plan.tools.left, top: plan.tools.top, width: plan.tools.width, height: plan.tools.height, '--tool': `${plan.tools.isRow ? plan.tools.height : plan.tools.width}px` } as CSSProperties}>
            <RoundButton color="white" icon="undo" label={t(S.undo)} sound={null} disabled={!tower.canUndo} onClick={tower.undo} className="tw-tool" />
            {hasNumbers && (
              <span className="tw-count" role="img" aria-label={tn(MOVES, moves)}>
                <Hop />
                <b>{n(moves)}</b>
              </span>
            )}
            {hasNumbers && <RoundButton color="white" icon="restart" label={t(S.again)} sound={null} disabled={!tower.canRestart} onClick={tower.restart} className="tw-tool" />}
          </div>
          {solvedWith !== null && hasNumbers && (
            <div className="tw-words" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} style={plan.words}>
              <Caption size="lg">{tn(...lastWords(solvedWith))}</Caption>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Golden dots that lead from one stick to another. */
function Way({ from, to, size }: { from: { x: number; y: number }; to: { x: number; y: number }; size: number }) {
  const [dots, dot] = [7, Math.max(8, size * 0.62)];
  const lift = Math.min(from.y - dot, dot * 2.6);
  return (
    <>
      {Array.from({ length: dots }, (_, i) => {
        const share = (i + 0.5) / dots;
        return (
          <i
            key={i}
            className="tw-dot"
            style={{ left: from.x + (to.x - from.x) * share, top: from.y - Math.sin(share * Math.PI) * lift, width: dot * (0.7 + share * 0.6), height: dot * (0.7 + share * 0.6), '--place': i } as CSSProperties}
          />
        );
      })}
    </>
  );
}

/** The sign for a move: from one stick to another. */
const Hop = () => (
  <svg viewBox="0 0 48 30" aria-hidden="true">
    <path d="M8 22C10 4 34 2 39 18" fill="none" stroke="#8F62F7" strokeWidth="5" strokeLinecap="round" />
    <path d="M30.5 15.5 40 23.5 45.5 12.5Z" fill="#8F62F7" stroke="#8F62F7" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="8" cy="23" r="5" fill="#FFC928" />
  </svg>
);
