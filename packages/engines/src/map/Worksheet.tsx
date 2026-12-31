import { AnswerBox, Picture, WorksheetPage, WritingLine, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { WONDERS } from './countries.ts';
import { Guest } from './guests.tsx';
import { GUESTS, homesOf } from './homes.ts';
import { GUEST, type MapConfig, type MapRound } from './logic.ts';
import { sheetsFor, type AnimalSheet, type LandSheet, type WonderSheet } from './paper.ts';
import { PaperMap, type Mark } from './PaperMap.tsx';
import { homeAt, placeOf } from './plan.ts';
import { S } from './strings.ts';
import { useWords } from './words.ts';
import { Wonder } from './wonders.tsx';
import './paper.css';

/** Numbers run over the map from the left to the right, so they tell nothing. */
const numbered = (spots: { id: string; x: number; y: number }[]): Mark[] => spots.toSorted((a, b) => a.x - b.x).map((spot, i) => ({ ...spot, number: i + 1 }));
const spotIn = (map: string, id: string) => ({ id, x: placeOf(map, id)[0], y: placeOf(map, id)[1] });

export function Worksheet({ rounds, env }: WorksheetProps<MapConfig, MapRound>) {
  const { t } = useLocale();
  const sheets = sheetsFor(rounds, (id, by) => {
    const resource = env.resource(id);
    return id.startsWith(GUEST) ? GUESTS[id.slice(GUEST.length)][by] : resource ? homesOf(resource, by) : [];
  });
  return sheets.map((sheet, i) => (
    <WorksheetPage key={i} page={i + 1} pages={sheets.length} instruction={t(sheet.kind === 'animals' ? S.paperAnimals : sheet.kind === 'wonders' ? S.paperWonders : sheet.capitals ? S.paperCapitals : S.paperNames)}>
      {sheet.kind === 'animals' ? <Animals sheet={sheet} env={env} /> : sheet.kind === 'wonders' ? <Wonders sheet={sheet} /> : <Lands sheet={sheet} />}
    </WorksheetPage>
  ));
}

function Lands({ sheet: { map, ids, capitals, words: hasWords } }: { sheet: LandSheet }) {
  const words = useWords();
  const { t, n } = useLocale();
  const marks = numbered(ids.map((id) => spotIn(map, id)));
  // By the alphabet, so that the order gives nothing away.
  const names = ids.map((id) => words.place(map, id)).sort((a, b) => a.localeCompare(b, words.lang));
  return (
    <div className="mp-paper">
      <PaperMap map={map} ids={ids} marks={marks} height={map === 'lebanon' || capitals ? 116 : 122} />
      {hasWords && (
        <p className="mp-paper-words">
          <small>{t(S.words)}</small>
          {names.map((name) => <b key={name}>{name}</b>)}
        </p>
      )}
      <ol className="mp-paper-lines" data-wide={capitals || undefined}>
        {marks.map(({ id, number }) => (
          <li key={id}>
            <b>{n(number)}</b>
            <WritingLine height={11}>{words.place(map, id)}</WritingLine>
            {capitals && <WritingLine height={11}>{words.place(map, id, true)}</WritingLine>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Animals({ sheet: { by, places, things }, env }: { sheet: AnimalSheet; env: WorksheetProps['env'] }) {
  const words = useWords();
  const { n } = useLocale();
  /** Some live in several places, and each of them is right. */
  const right = (homes: string[]) => marks.filter((mark) => homes.includes(mark.id)).map(({ number }) => n(number));
  const marks = numbered(places.map((id) => ({ id, x: homeAt(id)[0], y: homeAt(id)[1] })));
  return (
    <div className="mp-paper">
      <PaperMap map="continents" ids={by === 'habitat' ? [] : places} marks={marks} height={104} />
      <Legend items={marks.map(({ id, number }) => [number, words.home(by, id)])} />
      <ul className="mp-paper-things">
        {things.map(({ id, homes }) => (
          <li key={id}>
            <span className="mp-paper-picture">{id.startsWith(GUEST) ? <Guest id={id.slice(GUEST.length)} /> : <Picture resource={env.resource(id)} still alt="" />}</span>
            <small>{words.t(words.animal(id, env.resource))}</small>
            {/* Wide enough for several numbers, and as wide for everybody, so that the box gives nothing away. */}
            <AnswerBox size={12} style={{ width: '20mm' }}>{homes.length === 1 ? right(homes)[0] : <small>{right(homes).join(' · ')}</small>}</AnswerBox>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Wonders({ sheet: { ids, names } }: { sheet: WonderSheet }) {
  const words = useWords();
  const { n } = useLocale();
  const marks = numbered(ids.map((id) => spotIn('world', WONDERS[id])));
  return (
    <div className="mp-paper">
      <PaperMap map="world" ids={ids.map((id) => WONDERS[id])} marks={marks} height={104} />
      {names && <Legend items={marks.map(({ id, number }) => [number, words.place('world', id)])} />}
      <ul className="mp-paper-things">
        {ids.map((id) => (
          <li key={id}>
            <span className="mp-paper-picture"><Wonder id={id} /></span>
            <small>{words.wonder(id)}</small>
            <AnswerBox size={12}>{marks.filter((mark) => mark.id === WONDERS[id]).map(({ number }) => n(number))}</AnswerBox>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Legend({ items }: { items: [number, string][] }) {
  const { n } = useLocale();
  return (
    <p className="mp-paper-words">
      {items.map(([number, name]) => (
        <span key={number}>
          <i>{n(number)}</i> {name}
        </span>
      ))}
    </p>
  );
}
