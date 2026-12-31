import { useMemo } from 'react';
import { Drawing } from '@zero1/art';
import { ExercisePages, FitText, Picture, TickCircle, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { handSvg } from './hands.ts';
import { layoutOf, spotAt } from './layout.ts';
import { closeUp } from './Mini.tsx';
import type { HandsRound, NameRound, WhereConfig, WhereRound } from './logic.ts';
import { personSvg } from './people.ts';
import { inPicture } from './plan.ts';
import { boxStyle, SceneView } from './SceneView.tsx';
import { PAPER } from './strings.ts';
import './where.css';
import { questionFor, wordsFor } from './words.ts';

/** Pixels in one millimetre on paper. */
const MM = 96 / 25.4;
/** The picture of a question, in millimetres. */
const SCENE = { width: 84, height: 50 };
/** The colours that the children use, on the teacher's copy. */
const PENCIL = { left: '#FF9C8F', right: '#93B8FF' };

type Paper = WorksheetProps<WhereConfig, WhereRound>;

export function Worksheet({ rounds, env, answers }: Paper) {
  const { t } = useLocale();
  const places = rounds.filter((round): round is NameRound => round.mode === 'name');
  const hands = rounds.filter((round): round is HandsRound => round.mode === 'hands');
  if (hands.length > 0) return <Hands rounds={hands} answers={answers} />;
  return (
    <ExercisePages items={places} perPage={4} instruction={t(PAPER.tick)}>
      {(round) => <Question round={round} env={env} />}
    </ExercisePages>
  );
}

function Question({ round: { world, thingId, answer, choices }, env }: { round: NameRound; env: Paper['env'] }) {
  const { t, lang } = useLocale();
  const thing = env.resource(thingId);
  const layout = useMemo(() => layoutOf(world), [world]);
  const frame = closeUp(layout, answer, SCENE.width * MM, SCENE.height * MM);
  const { box, layer } = spotAt(layout, answer);
  return (
    <div className="wh-paper">
      <span className="wh-paper-scene" style={{ width: `${SCENE.width}mm`, height: `${SCENE.height}mm` }}>
        <SceneView world={world} layout={layout} frame={frame} plain>
          <span className="wh-ghost" style={boxStyle(frame, box, layer)}>
            <Picture resource={thing} still alt="" />
          </span>
        </SceneView>
      </span>
      <div className="wh-paper-words">
        <strong>{thing && questionFor(thing, lang, t)}</strong>
        {choices.map((place) => (
          <span key={place}>
            <TickCircle right={place === answer.replace(':other', '')} />
            <FitText>{wordsFor(world, place, t)}</FitText>
          </span>
        ))}
      </div>
    </div>
  );
}

/** So many hands share a page. */
const PER_PAGE = 9;

function Hands({ rounds, answers }: { rounds: HandsRound[]; answers: boolean }) {
  const { t, n } = useLocale();
  const pages = Math.ceil(rounds.length / PER_PAGE);
  const hasPeople = rounds.some(({ who }) => who !== 'hand');
  return Array.from({ length: pages }, (_, page) => (
    <WorksheetPage key={page} page={page + 1} pages={pages} instruction={hasPeople ? `${t(PAPER.hands)} ${t(PAPER.raised)}` : t(PAPER.hands)}>
      <ol className="wh-paper-hands" data-few={rounds.length <= 6 || undefined}>
        {rounds.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map(({ who, side, seen, turn }, i) => {
          const paint = answers ? PENCIL[side] : '#FFFFFF';
          return (
            <li key={i}>
              <b>{n(page * PER_PAGE + i + 1)}</b>
              {who === 'hand' ? (
                <Drawing svg={handSvg({ side, seen, turn, paper: paint })} />
              ) : (
                <Drawing svg={personSvg(who, seen, { raised: inPicture(side, seen), mitt: side === 'left' ? 'red' : 'blue', isBlank: !answers })} style={{ rotate: `${turn}deg`, scale: '0.8' }} />
              )}
            </li>
          );
        })}
      </ol>
    </WorksheetPage>
  ));
}
