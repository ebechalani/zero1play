// On paper: pictures and their words to be joined, or the planets with their names and questions.
import { ExercisePages, FitText, JoinColumns, PictureBox, TickCircle, WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './discover.css';
import type { AskRound, DiscoverConfig, DiscoverRound } from './logic.ts';
import { Planet } from './Planet.tsx';
import { isPlanet, PLANETS, type SkyId } from './pools.ts';
import { sentenceOf } from './questions.ts';
import { SKY_WORDS } from './sky.ts';
import { S } from './strings.ts';

type Paper = WorksheetProps<DiscoverConfig, DiscoverRound>;

export function Worksheet(props: Paper) {
  const { config, rounds } = props;
  const things = rounds.flatMap((round) => (round.kind === 'look' ? round.things : []));
  return config.topic === 'planets' ? <Planets {...props} things={things} /> : <Words {...props} things={things} />;
}

/** So many pictures stand in one column at most. */
const ROWS = 6;

function Words({ things, env }: Paper & { things: string[] }) {
  const { t } = useLocale();
  // Two pages with four each are better than one with six and one with two.
  const size = Math.ceil(things.length / Math.ceil(things.length / ROWS));
  const groups = Array.from({ length: Math.ceil(things.length / size) }, (_, i) => things.slice(i * size, (i + 1) * size));
  const box = Math.min(38, 200 / size);
  return (
    <ExercisePages items={groups} perPage={1} instruction={t(S.joinWords)}>
      {(group) => (
        <JoinColumns
          className="di-paper-join"
          start={group.map((id) => ({ id, children: <PictureBox resource={env.resource(id)} size={box} /> }))}
          end={apart(group).map((id) => ({ id: `word-${id}`, children: <FitText className="di-paper-word">{t(env.resource(id)?.name)}</FitText> }))}
          links={group.map((id) => ({ from: id, to: `word-${id}` }))}
        />
      )}
    </ExercisePages>
  );
}

/** Every word stands somewhere else than its picture, and not simply one row further. */
const apart = (ids: string[]) => {
  const step = ids.length > 4 ? 2 : 1;
  return ids.map((_, i) => ids[(i + step) % ids.length]).map((id, i, all) => (ids.length > 4 && i % 2 === 0 && all[i + 1] && all[i + 1] !== ids[i] && id !== ids[i + 1] ? all[i + 1] : ids.length > 4 && i % 2 === 1 && all[i - 1] !== ids[i] && all[i] !== ids[i - 1] ? all[i - 1] : id));
};

/** Questions that need no ears. */
const isWritten = (round: DiscoverRound): round is AskRound => round.kind === 'ask' && (round.type === 'riddle' || round.type === 'after');

function Planets({ things, rounds, env }: Paper & { things: string[] }) {
  const { t, n } = useLocale();
  const row = PLANETS.filter((id) => things.includes(id));
  const asks = rounds.filter(isWritten).slice(0, 4);
  const pages = asks.length > 0 ? 2 : 1;
  const names = row.map((id) => t(SKY_WORDS[id])).toSorted((a, b) => a.localeCompare(b, env.lang));
  return (
    <>
      <WorksheetPage instruction={t(S.writePlanets)} page={1} pages={pages}>
        <ul className="di-paper-bank">
          {names.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <div className="di-paper-sky" dir="ltr" data-many={row.length > 4 || undefined}>
          <span className="di-paper-sun">
            <Planet id="sun" />
          </span>
          {row.map((id, i) => (
            <span key={id}>
              <small>{n(i + 1)}</small>
              <Planet id={id} />
              <WritingLine height={12}>{t(SKY_WORDS[id])}</WritingLine>
            </span>
          ))}
        </div>
      </WorksheetPage>
      {pages > 1 && (
        <WorksheetPage instruction={t(S.tickPlanets)} page={2} pages={pages}>
          <ol className="di-paper-asks">
            {asks.map((ask, i) => (
              <li key={i}>
                <p>
                  <b>{n(i + 1)}</b> {sentenceOf(ask, { ...env } as Parameters<typeof sentenceOf>[1], t, null)}
                </p>
                <div>
                  {ask.choices.filter((id) => isPlanet(id) || id === ask.answer).map((id) => (
                    <span key={id}>
                      <Planet id={id as SkyId} />
                      <span>{t(SKY_WORDS[id as SkyId])}</span>
                      <TickCircle right={id === ask.answer} />
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </WorksheetPage>
      )}
    </>
  );
}
