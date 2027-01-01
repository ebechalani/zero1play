import { useMemo, useRef, type CSSProperties } from 'react';
import { DragArea, FitPieces, NumberTile, UNKNOWN, useChoices, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { useFirstFocus, WATCH_KEYS } from '../counting/counting.ts';
import { planTable, sumLetter, type Box } from './layout.ts';
import type { ShareConfig, ShareRound } from './logic.ts';
import type { Place } from './sharing.ts';
import { S } from './strings.ts';
import { placeAt, Sign, Table } from './Table.tsx';
import { useAnswering, type Phase } from './useAnswering.ts';

/** First the number, then the things are dealt out, and everybody sees whether it was right. */
export function HowMany({ round, env, api }: Pick<StageProps<ShareConfig, ShareRound>, 'round' | 'env' | 'api'>) {
  const { t, n } = useLocale();
  const { friends, count, each, rest, hasJar, choices, restChoices, hasSum } = round;
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const plan = useMemo(
    () => (width > 0 ? planTable({ width, height, scale: env.scale, friends: friends.length, onPlate: Math.max(4, ...choices), things: count, hasJar, hasButton: false, choices: choices.length, hasSum }) : null),
    [width, height, env.scale, friends, choices, count, hasJar, hasSum],
  );
  const game = useAnswering({ round, env, api }, stage);
  const { phase, laid, trial, isDone, isDealing } = game;
  useFirstFocus(stage, plan !== null, '.share-answers button');
  if (!plan) return <div ref={stage} className="share-stage" />;

  const isEachKnown = phase !== 'each' || env.reveal;
  const signOf = (place: Place) => {
    if (place === 'platter') return game.isUntouched && <Sign>{n(count)}</Sign>;
    if (place === 'jar') return isDone ? <Sign kind="right">{n(rest)}</Sign> : null;
    if (trial !== null) return <Sign>{n(laid.plates[place].length)}</Sign>;
    return isEachKnown && <Sign kind="right">{n(each)}</Sign>;
  };
  return (
    <div ref={stage} className="share-stage" data-mode="how-many" style={{ '--z1-speed': env.speed } as CSSProperties} {...WATCH_KEYS}>
      <p className="sr-only">{t(S.table, { count: n(count), friends: n(friends.length) })}</p>
      {/* Nothing can be moved here, but things glide to their places in the same way. */}
      <DragArea env={{ ...env, paused: true }} api={{ sfx: () => {}, announce: () => {} }} onDrop={() => false}>
        <Table
          {...{ round, env, plan, laid, signOf }}
          isActive={false}
          mood={isDone ? 'happy' : 'calm'}
          envied={trial === null ? null : lookAtRichest(laid.plates.map(({ length }) => length))}
          slotsOf={trial === null ? undefined : () => trial}
          asks={env.reveal || trial !== null || phase === 'dealing' ? undefined : phase === 'each' ? 'plates' : 'jar'}
          greet={game.greet}
          isGrouped={game.hint > 0 && !isDealing && game.isUntouched}
        />
        {plan.sum && <SumSign box={plan.sum} {...{ round, isEachKnown }} isRestKnown={isDealing} asks={phase} />}
        {plan.answers && (
          <div className="share-answers" role="group" aria-label={t(S.numbers)} style={placeAt(plan.answers)}>
            <Answers key={phase === 'rest' ? 'rest' : 'each'} {...{ env, api, game }} question={phase === 'rest' ? 'rest' : 'each'} numbers={phase === 'rest' ? restChoices : choices} answer={phase === 'rest' ? rest : each} />
          </div>
        )}
      </DragArea>
    </div>
  );
}

/** Those who got fewer look at the first who has all of them. */
function lookAtRichest(haves: readonly number[]) {
  const most = Math.max(...haves);
  const by = haves.flatMap((have, i) => (have < most ? [i] : []));
  return by.length > 0 ? { by, plate: haves.indexOf(most) } : null;
}

function Answers({ env, api, game, question, numbers, answer }: Pick<StageProps, 'env' | 'api'> & { game: ReturnType<typeof useAnswering>; question: Exclude<Phase, 'dealing'>; numbers: readonly number[]; answer: number }) {
  const { state, choose } = useNumbers({ env: { ...env, hint: game.hint, paused: env.paused || (game.isDealing && !env.reveal) }, api, question, numbers, answer, onRight: game.right });
  return (
    <FitPieces count={numbers.length} gap={10} max={150}>
      {numbers.map((value) => (
        <NumberTile
          key={value}
          value={value}
          state={state(value)}
          paint="white"
          onPress={(tile) => {
            choose(value, tile);
            if (value !== answer && game.isActive) game.miss(value);
          }}
        />
      ))}
    </FitPieces>
  );
}

/** `useChoices` for numbers. */
function useNumbers({ env, api, question, numbers, answer, onRight }: Pick<StageProps, 'env' | 'api'> & { question: string; numbers: readonly number[]; answer: number; onRight(): void }) {
  const choices = useChoices({ env, api, ids: numbers.map(String), answerId: String(answer), question, onRight });
  return { state: (value: number) => choices.stateOf(String(value)), choose: (value: number, tile: HTMLElement) => choices.choose(String(value), tile) };
}

/** 22 ÷ 4 = 5, and two in the jar. */
function SumSign({ box, round: { count, friends, each, rest, hasJar }, isEachKnown, isRestKnown, asks }: { box: Box; round: ShareRound; isEachKnown: boolean; isRestKnown: boolean; asks: Phase }) {
  const { t, n } = useLocale();
  return (
    <div className="share-sum" dir="ltr" style={{ ...placeAt(box), fontSize: sumLetter(box, hasJar) }}>
      <span className="share-sum-paper">
        <span>{n(count)}</span>
        <i>{t(S.divided)}</i>
        <span>{n(friends.length)}</span>
        <i>=</i>
        <b className={cx('share-gap', isEachKnown && 'share-known')} data-asks={(asks === 'each' && !isEachKnown) || undefined}>{isEachKnown ? n(each) : t(UNKNOWN)}</b>
        {hasJar && (
          <>
            <SmallJar />
            <b className={cx('share-gap', isRestKnown && 'share-known')} data-asks={(asks === 'rest' && !isRestKnown) || undefined}>{isRestKnown ? n(rest) : t(UNKNOWN)}</b>
          </>
        )}
      </span>
    </div>
  );
}

/** Stands before the rest, as it does on the table. */
const SmallJar = () => (
  <svg viewBox="0 0 40 46" className="share-small-jar" aria-hidden>
    <rect x="3" y="9" width="34" height="35" rx="10" fill="#7FB3DF" /><rect x="3" y="8" width="33" height="34" rx="10" fill="#D8F0FC" />
    <rect x="6" y="2" width="28" height="9" rx="4.500" fill="#E0455A" /><rect x="6" y="1.500" width="27" height="7.500" rx="3.700" fill="#FF7F7A" />
    <path d="M8.500 18V28" stroke="#FFF" strokeWidth="3.600" strokeLinecap="round" />
  </svg>
);
