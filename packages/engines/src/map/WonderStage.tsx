import { useMemo, useState } from 'react';
import { FitText, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { Ask } from './Ask.tsx';
import { WONDERS } from './countries.ts';
import { Labels } from './Labels.tsx';
import { tableFor } from './layout.ts';
import type { WonderRound } from './logic.ts';
import { WONDER_NAMES, WONDER_TALES } from './names.ts';
import { labelsFor } from './naming.ts';
import { outlineOf } from './maps.ts';
import { paintsFor } from './paints.ts';
import { placeOf } from './plan.ts';
import { Puzzle, type PuzzlePiece, type PuzzlePlace } from './Puzzle.tsx';
import { fontFor, hitsFor } from './spots.ts';
import { S } from './strings.ts';
import { told } from './told.ts';
import { useWords } from './words.ts';
import { Wonder } from './wonders.tsx';

type WonderId = keyof typeof WONDER_TALES;
/** Milliseconds. Where there is no voice, a child reads the sentence alone. */
const READING = 5000;

/** Models of famous places go to their countries, and each has something to tell. */
export function WonderStage({ round: { ids, colours, names }, env, api, size, isFirst }: { round: WonderRound; env: StageEnv; api: StageApi; size: Size; isFirst: boolean }) {
  const words = useWords();
  const small = Math.min(size.width, size.height);
  /** What the board above the map says: a name, or the story of what found its place. */
  const [topic, setTopic] = useState<{ id: WonderId; isTale: boolean }>();
  const countries = useMemo(() => ids.map((id) => WONDERS[id]), [ids]);
  const table = useMemo(() => tableFor({ size, map: 'world', ids: countries, count: ids.length, kind: 'thing', scale: env.scale, hasBar: true }), [size, countries, ids, env.scale]);
  const { frame } = table;
  const font = fontFor(small, env.scale);
  const paint = paintsFor('world', countries, (country) => outlineOf('world').land(country).tint);

  const middles = countries.map((id) => ({ id, x: (placeOf('world', id)[0] - frame.x) * frame.scale, y: (placeOf('world', id)[1] - frame.y) * frame.scale }));
  const near = Math.min(...middles.flatMap((one, i) => middles.slice(i + 1).map((other) => Math.max(Math.abs(one.x - other.x), Math.abs(one.y - other.y)))));
  const stand = Math.round(Math.min(near * 0.8, 104 * env.scale, Math.max(40, frame.width * 0.095)));
  const hits = hitsFor(middles.map((one) => ({ ...one, size: { width: stand * 1.5, height: stand * 1.5 } })), frame);

  const text = (isSpoken: boolean) => {
    const read = isSpoken ? words.spoken : words.t;
    return topic ? (topic.isTale ? words.tale(topic.id, read) : isSpoken ? read(WONDER_NAMES[topic.id]) : words.wonder(topic.id)) : read(S.whichCountry);
  };
  const places = middles.map(({ id, x, y }): PuzzlePlace => ({
    id, x, y, hit: hits.get(id)!, label: words.place('world', id),
    look: (view, isHinted) => (
      <span className="mp-stand" data-view={view} data-hint={isHinted || undefined} style={{ width: stand, height: stand * 0.5, '--light': colours ? paint(id).light : '#fff', '--base': colours ? paint(id).base : '#dbe6ff', '--deep': colours ? paint(id).edge : '#7f95d6' } as React.CSSProperties} />
    ),
  }));
  const pieces = ids.map((id): PuzzlePiece => ({
    id, label: words.wonder(id), homes: [WONDERS[id]],
    look: (
      <>
        <span className="mp-piece-picture">
          <Wonder id={id} className="mp-model" />
        </span>
        <FitText className="mp-piece-name" style={colours ? { background: paint(WONDERS[id]).light } : undefined}>{words.wonder(id)}</FitText>
      </>
    ),
  }));
  // On the last level the map keeps its names to itself until a place has found its country.
  const labels = (known: (id: string) => boolean) =>
    labelsFor(middles.filter(({ id }) => names || known(id)).map(({ id, x, y }) => ({ id, x, y, text: words.place('world', id), away: stand * 0.3, isBeside: true })), frame, font);

  return (
    <Puzzle
      env={env} api={api} table={table} pieces={pieces} places={places} isFirst={isFirst} kind="thing"
      bar={<Ask text={text(false)} style={{ height: table.bar }} isTale={topic?.isTale} onPress={() => void api.say(text(true))} />}
      board={{ map: 'world', paint, colours }}
      look={(settled, glows) => (id) => ([...settled.values()].includes(id) ? 'full' : glows.includes(id) ? 'glow' : countries.includes(id) ? 'hole' : 'rest')}
      settledLook={(id) => ({ look: <Wonder id={id} className="mp-model" />, box: { x: -stand * 0.55, y: -stand * 0.98, width: stand * 1.1, height: stand * 1.1 } })}
      over={(settled) => <Labels labels={labels((id) => [...settled.values()].includes(id))} font={font} />}
      tellPiece={(id) => {
        setTopic({ id: id as WonderId, isTale: false });
        void api.say(words.spoken(WONDER_NAMES[id as WonderId]));
      }}
      tellPlace={(id) => void api.say(words.spoken(S.thatIs, { name: words.inSentence('world', id) }))}
      tellRight={(id) => {
        setTopic({ id: id as WonderId, isTale: true });
        return told(api.say(words.tale(id as WonderId, words.spoken)), env.speed, READING);
      }}
    />
  );
}
