import { ExercisePages, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { pictureOf, placesOf, type Shown } from './changes.ts';
import './differences.css';
import { circleOf, Landscape } from './Landscape.tsx';
import type { DetailRound, DifferencesConfig, DifferencesRound, TwoRound } from './logic.ts';
import { bestPoint, useLooks } from './looks.ts';
import { Porthole } from './Porthole.tsx';
import './paper.css';
import type { Thing } from './scene.ts';
import { S } from './strings.ts';

type Props = WorksheetProps<DifferencesConfig, DifferencesRound>;
type Env = Props['env'];

const MM = 96 / 25.4;
/** Two pictures fill a page. */
const LARGE = { width: 176 * MM, height: 99 * MM };
/** Beside it there is room for the detail. */
const SMALL = { width: 118 * MM, height: 92 * MM };

interface SheetProps {
  round: DifferencesRound;
  things: Shown[];
  env: Env;
  size: { width: number; height: number };
  /** What an answer puts a ring around. */
  rings?: Thing[];
}

/** The scenery is pale, so that there is something to see on every printer, and room for a pencil. */
const Sheet = ({ round, things, env, size, rings = [] }: SheetProps) => (
  <div className="df-sheet" style={size}>
    <Landscape place={env.resource(round.placeId ?? '')} things={things} resource={env.resource} {...size}>
      {rings.map((thing, i) => (
        <span key={i} className="df-sheet-ring" style={circleOf(thing, size.width, size.height, 1.12)} />
      ))}
    </Landscape>
  </div>
);

function TwoPages({ rounds, env, answers }: { rounds: TwoRound[]; env: Env; answers: boolean }) {
  const { t } = useLocale();
  return rounds.map((round, page) => {
    // Without colours, and drawn so small, only clear changes can be seen on paper.
    const changes = round.changes.map(({ plain, edit, ...change }) => ({ ...change, side: 1 as const, edit: plain ?? edit }));
    return (
      <WorksheetPage key={page} page={page + 1} pages={rounds.length} instruction={t(S.paperTwo)}>
        <div className="df-page" dir="ltr">
          <Sheet round={round} things={pictureOf(round.things, changes, 0)} env={env} size={LARGE} />
          <Sheet round={round} things={pictureOf(round.things, changes, 1)} env={env} size={LARGE} rings={answers ? changes.map((change) => placesOf(round.things, change).at(-1)!) : []} />
        </div>
        <p className="df-tally">
          <span>{t(S.paperCount)}</span>
          {changes.map(({ at }) => (
            <i key={at} />
          ))}
        </p>
      </WorksheetPage>
    );
  });
}

function DetailExercise({ round, env, answers }: { round: DetailRound; env: Env; answers: boolean }) {
  const target = round.things[round.target];
  const resource = env.resource(target.id);
  const looks = useLooks([resource]);
  const things = round.things.map((thing, at) => ({ ...thing, at }));
  return (
    <div className="df-exercise" dir="ltr">
      <div className="df-sheet-detail">
        {looks && (
          <Porthole
            size={42 * MM}
            picture={SMALL}
            placeId={round.placeId}
            things={things}
            target={target}
            point={bestPoint(looks(resource), round.points, round.radius, round.isTricky)}
            radius={round.radius}
            turns={round.turns}
            resource={env.resource}
            isPlain
          />
        )}
      </div>
      <Sheet round={round} things={things} env={env} size={SMALL} rings={answers ? [target] : []} />
    </div>
  );
}

export function Worksheet({ rounds, env, answers }: Props) {
  const { t } = useLocale();
  const two = rounds.filter((round) => round.mode === 'two');
  if (two.length > 0) return <TwoPages rounds={two} env={env} answers={answers} />;
  const details = rounds.filter((round) => round.mode === 'detail');
  return (
    <ExercisePages items={details} perPage={2} instruction={t(S.paperDetail)}>
      {(round) => <DetailExercise round={round} env={env} answers={answers} />}
    </ExercisePages>
  );
}
