import { useMemo } from 'react';
import { FitText, Picture, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { Ground } from './Ground.tsx';
import { Guest } from './guests.tsx';
import { Habitat } from './habitats.tsx';
import { Labels } from './Labels.tsx';
import { tableFor } from './layout.ts';
import { GUEST, type AnimalRound } from './logic.ts';
import { labelsFor } from './naming.ts';
import { CONTINENT_TINTS } from './paints.ts';
import { homeAt } from './plan.ts';
import { Puzzle, type PuzzlePiece, type PuzzlePlace } from './Puzzle.tsx';
import { fontFor, hitsFor, within } from './spots.ts';
import { S } from './strings.ts';
import { told } from './told.ts';
import { useWords } from './words.ts';

/** Where the animals of one place stand around its picture, in shares of its size: left, right, then in front. */
const SEATS = [[-0.5, 0.3], [0.5, 0.3], [0, 0.56]] as const;
/** Without a picture they gather in the middle of their continent. */
const HERD = [[0, 0], [-0.62, 0.3], [0.62, 0.3]] as const;

export function AnimalStage({ round: { by, places: homes, things }, env, api, size, isFirst }: { round: AnimalRound; env: StageEnv; api: StageApi; size: Size; isFirst: boolean }) {
  const words = useWords();
  const small = Math.min(size.width, size.height);
  const isHabitat = by === 'habitat';
  const table = useMemo(() => tableFor({ size, map: 'continents', ids: homes, count: things.length, kind: env.showWords ? 'thing' : 'bare', scale: env.scale, hasBar: false }), [size, homes, things, env.scale, env.showWords]);
  const { frame } = table;
  const font = fontFor(small, env.scale);
  const spots = homes.map((id) => ({ id, x: (homeAt(id)[0] - frame.x) * frame.scale, y: (homeAt(id)[1] - frame.y) * frame.scale }));
  const near = Math.min(...spots.flatMap((one, i) => spots.slice(i + 1).map((other) => Math.max(Math.abs(one.x - other.x), Math.abs(one.y - other.y)))));
  const medal = Math.round(Math.min(near * 0.94, 132 * env.scale, Math.max(46, frame.width * 0.125)));
  const middles = spots.map((spot) => within(spot, frame, medal * 0.5 + 3));
  const beast = Math.max(30, Math.round(medal * (isHabitat ? 0.66 : 0.74)));
  const hits = hitsFor(middles.map((one) => ({ ...one, size: { width: medal * 1.5, height: medal * 1.4 } })), frame);

  const nameOf = (id: string) => words.t(words.animal(id, env.resource));
  const animal = (id: string) => (id.startsWith(GUEST) ? <Guest id={id.slice(GUEST.length)} className="mp-animal" /> : <Picture resource={env.resource(id)} alt="" className="mp-animal" />);
  const say = (id: string) => {
    const resource = id.startsWith(GUEST) ? undefined : env.resource(id);
    return resource ? api.sayResource(resource) : api.say(words.spoken(words.animal(id, env.resource)));
  };

  const places = middles.map(({ id, x, y }): PuzzlePlace => ({
    id, x, y, hit: hits.get(id)!, room: SEATS.length, label: words.home(by, id),
    look: (view, isHinted) => (
      <span className={isHabitat ? 'mp-medal' : 'mp-meadow'} data-view={view} data-hint={isHinted || undefined} style={{ width: medal, height: medal }}>
        {isHabitat && <Habitat id={id} />}
      </span>
    ),
  }));
  const pieces = things.map(({ id, homes: right }): PuzzlePiece => ({
    id, label: nameOf(id), homes: right,
    look: (
      <>
        <span className="mp-piece-picture">{animal(id)}</span>
        {env.showWords && <FitText className="mp-piece-name">{nameOf(id)}</FitText>}
      </>
    ),
  }));
  const labels = labelsFor(middles.map((one) => ({ ...one, text: words.home(by, one.id), away: medal / 2 + (isHabitat ? 1 : 3), isBeside: true })), frame, font, middles.map(({ x, y }) => ({ x, y, r: medal * 0.46 })));

  return (
    <Puzzle
      env={env} api={api} table={table} pieces={pieces} places={places} isFirst={isFirst} kind="thing"
      board={{ map: 'continents', paint: (id) => CONTINENT_TINTS[id], ground: isHabitat ? <Ground /> : undefined }}
      look={(_, glows) => (id) => (isHabitat || !homes.includes(id) ? 'rest' : glows.includes(id) ? 'glow' : 'full')}
      settledLook={(id, _, index) => {
        const [x, y] = (isHabitat ? SEATS : HERD)[index];
        return { look: animal(id), box: { x: x * medal - beast / 2, y: y * medal - beast / 2, width: beast, height: beast } };
      }}
      over={() => <Labels labels={labels} font={font} />}
      tellPiece={(id) => void say(id)}
      tellPlace={(id) => void api.say(words.spoken(S.thatIs, { name: words.homeInSentence(by, id) }))}
      tellRight={(id, place) => told(api.say(words.spoken(S.livesHere, { animal: words.spoken(words.animal(id, env.resource)), name: words.homeInSentence(by, place) })), env.speed)}
      resourceOf={(id) => (id.startsWith(GUEST) ? undefined : id)}
    />
  );
}
