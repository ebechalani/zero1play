import { Fragment, type CSSProperties } from 'react';
import { AnswerBox, ExercisePages, Picture, TickCircle, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { doorOf, type EvenRound } from './crowds.ts';
import type { MoreRound, Side } from './groups.ts';
import { arrangeCrowd, arrangeGroups, type Arrangement } from './layout.ts';
import type { CompareConfig, CompareRound } from './logic.ts';
import './paper.css';
import type { SignRound } from './sides.ts';
import { PAPER, S } from './strings.ts';
import { useSentences } from './useSentences.ts';

const isMore = (round: CompareRound): round is MoreRound => round.mode === 'more';
const isSign = (round: CompareRound): round is SignRound => round.mode === 'sign';
const isEven = (round: CompareRound): round is EvenRound => round.mode === 'even';
const WRITTEN = { less: '<', equal: '=', greater: '>' };

/** Groups to tick, signs to write, and numbers to circle. */
export function Worksheet({ rounds, env, answers }: WorksheetProps<CompareConfig, CompareRound>) {
  const { t } = useLocale();
  const groups = rounds.filter(isMore);
  if (groups.length > 0) {
    const asks = new Set(groups.map(({ ask }) => ask));
    const task = t(asks.size > 1 ? PAPER.both : asks.has('more') ? PAPER.more : PAPER.fewer);
    return (
      <ExercisePages items={groups} perPage={4} instruction={groups[0].hasSame ? `${task} ${t(PAPER.same)}` : task}>
        {(round) => <Groups round={round} env={env} hasWord={asks.size > 1} />}
      </ExercisePages>
    );
  }
  const signs = rounds.filter(isSign);
  if (signs.length > 0) return <ExercisePages items={signs} perPage={8} instruction={t(PAPER.sign)}>{(round) => <Pair round={round} />}</ExercisePages>;

  const crowds = rounds.filter(isEven);
  if (crowds[0]?.hasThings) {
    const numbers = crowds.flatMap((round) => round.numbers.map((number, i) => ({ number, pictureId: round.pictureIds[i], seed: round.seed + i })));
    return <ExercisePages items={numbers} perPage={6} instruction={t(PAPER.crowd)}>{(crowd) => <Crowd {...crowd} env={env} answers={answers} />}</ExercisePages>;
  }
  return (
    <ExercisePages items={crowds} perPage={5} instruction={t(PAPER.number)}>
      {({ numbers }) => <Numbers numbers={numbers} answers={answers} />}
    </ExercisePages>
  );
}

type Env = WorksheetProps['env'];

/** Millimetres. */
const GROUP = { width: 62, height: 38 };
const CROWD = { width: 84, height: 24 };

const Printed = ({ env, spots, size, pictureId }: { env: Env; spots: Arrangement['spots']; size: number; pictureId: string | null }) =>
  spots.map(({ x, y, tilt }, i) => (
    <span key={i} style={{ left: `${x - size / 2}mm`, top: `${y - size / 2}mm`, width: `${size}mm`, height: `${size}mm`, transform: `rotate(${tilt}deg)` }}>
      {pictureId === null ? <i /> : <Picture resource={env.resource(pictureId)} still alt="" />}
    </span>
  ));

function Groups({ round, env, hasWord }: { round: MoreRound; env: Env; hasWord: boolean }) {
  const { t } = useLocale();
  const arranged = arrangeGroups(round, GROUP.width - 4, GROUP.height - 4);
  const group = (side: Side, { spots, size, boxes }: Arrangement) => (
    <div className="cmp-paper-group">
      <div style={{ width: `${GROUP.width}mm`, height: `${GROUP.height}mm` }}>
        <div>
          {boxes.map((box, i) => <u key={i} style={{ left: `${box.x}mm`, top: `${box.y}mm`, width: `${box.width}mm`, height: `${box.height}mm` }} />)}
          <Printed env={env} spots={spots} size={size} pictureId={round[side].pictureId} />
        </div>
      </div>
      <TickCircle right={round.answer === side} />
    </div>
  );
  return (
    <div className="cmp-paper" dir="ltr">
      {hasWord && <em dir="auto">{t(round.ask === 'more' ? S.more : S.fewer)}</em>}
      {group('left', arranged[0])}
      <div className="cmp-paper-group">
        {round.hasSame && <><b>=</b><TickCircle right={round.answer === 'same'} /></>}
      </div>
      {group('right', arranged[1])}
    </div>
  );
}

function Pair({ round: { left, right, answer, hasDots } }: { round: SignRound }) {
  const { written } = useSentences();
  return (
    <div className="cmp-paper cmp-paper-pair" dir="ltr">
      {([left, right] as const).map((side, i) => (
        <Fragment key={i}>
          {i === 1 && <AnswerBox size={17}><b>{WRITTEN[answer]}</b></AnswerBox>}
          <span>
            <b>{written(side)}</b>
            {hasDots && <span className="cmp-paper-dots">{Array.from({ length: side.value }, (_, k) => <i key={k} />)}</span>}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

function Crowd({ number, pictureId, seed, env, answers }: { number: number; pictureId: string | null; seed: number; env: Env; answers: boolean }) {
  const { n, t } = useLocale();
  const { size, anywhere, inPairs, pairs } = arrangeCrowd(number, CROWD.width, CROWD.height, seed);
  return (
    <div className="cmp-paper cmp-paper-crowd" dir="ltr">
      <b>{n(number)}</b>
      <div className="cmp-paper-things" style={{ width: `${CROWD.width}mm`, height: `${CROWD.height}mm` }}>
        {answers && pairs.map((pair, i) => <s key={i} style={{ left: `${pair.x}mm`, top: `${pair.y}mm`, width: `${pair.width}mm`, height: `${pair.height}mm` }} />)}
        <Printed env={env} spots={answers ? inPairs : anywhere} size={size} pictureId={pictureId} />
      </div>
      {(['even', 'odd'] as const).map((door) => (
        <span key={door} className="cmp-paper-door">
          <svg viewBox="0 0 40 46" aria-hidden>
            <path d="M3 45V20a17 17 0 0 1 34 0V45Z" />
            <path d="M12 45V29h16V45M20 29V45" />
            {(door === 'even' ? [[16, 13], [16, 20], [24, 13], [24, 20]] : [[14, 13], [14, 20], [25, 16.500]]).map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="2.300" />)}
          </svg>
          <small dir="auto">{t(S[door])}</small>
          <TickCircle right={doorOf(number) === door} />
        </span>
      ))}
    </div>
  );
}

function Numbers({ numbers, answers }: { numbers: readonly number[]; answers: boolean }) {
  const { n } = useLocale();
  return (
    <div className="cmp-paper cmp-paper-numbers" dir="ltr" style={{ '--count': numbers.length } as CSSProperties}>
      {numbers.map((number) => <b key={number} data-circled={(answers && doorOf(number) === 'even') || undefined}>{n(number)}</b>)}
    </div>
  );
}
