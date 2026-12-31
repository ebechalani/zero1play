import { useMemo } from 'react';
import { FitText, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { Labels } from './Labels.tsx';
import { LandPiece } from './LandPiece.tsx';
import { tableFor } from './layout.ts';
import type { LandRound } from './logic.ts';
import { outlineOf } from './maps.ts';
import { Habitat } from './habitats.tsx';
import { Hole, OceanPiece, Window } from './marks.tsx';
import { labelsFor } from './naming.ts';
import { paintsFor } from './paints.ts';
import { isOcean, OCEANS, placeOf } from './plan.ts';
import { Puzzle, type PuzzlePiece, type PuzzlePlace } from './Puzzle.tsx';
import { fontFor, hitsFor, isTiny, windowSize, within } from './spots.ts';
import { S } from './strings.ts';
import { told } from './told.ts';
import { roomAround } from './VinylLand.tsx';
import { useWords } from './words.ts';

/** A place is not called like its piece, and an ocean can have two of them. */
const seatOf = (id: string, index = 0) => `${id}@${index}`;
const ownerOf = (place: string) => place.split('@')[0];

/** Continents, countries and governorates go back to where they belong. */
export function LandStage({ round: { map, ids, capitals, colours, shapes }, env, api, size, isFirst }: { round: LandRound; env: StageEnv; api: StageApi; size: Size; isFirst: boolean }) {
  const words = useWords();
  const small = Math.min(size.width, size.height);
  const table = useMemo(() => tableFor({ size, map, ids, count: ids.length, kind: shapes ? 'land' : 'name', scale: env.scale, hasBar: false }), [size, map, ids, shapes, env.scale]);
  const { frame } = table;
  const font = fontFor(small, env.scale);
  const lens = windowSize(small, env.scale);
  const { land } = outlineOf(map);
  const paint = paintsFor(map, ids.filter((id) => !isOcean(id)), (id) => land(id).tint);
  const at = ([x, y]: readonly [number, number]) => ({ x: (x - frame.x) * frame.scale, y: (y - frame.y) * frame.scale });
  const nameOf = (id: string) => words.place(map, id, capitals);
  const isSmall = (id: string) => !isOcean(id) && isTiny(land(id).spot.r, frame.scale);

  // The ice of the south is one long stripe on this map, which nobody could hold. Its piece is a picture instead.
  const isRound = (id: string) => isOcean(id) || id === 'antarctica';
  const picture = (id: string) => (id === 'antarctica' ? <Habitat id={id} /> : isOcean(id) ? <OceanPiece /> : <LandPiece map={map} id={id} paint={paint(id)} />);

  const spots = ids.flatMap((id) => {
    if (isOcean(id)) return OCEANS[id].map((point, i) => ({ id: seatOf(id, i), ...within(at(point), frame, lens / 2 + 3), size: { width: 130 * env.scale, height: 110 * env.scale } }));
    const [x, y] = placeOf(map, id);
    const { width, height } = land(id).box;
    return [{ id: seatOf(id), ...within(at([x, y]), frame, lens / 2 + 3), size: { width: Math.max(lens, width * frame.scale), height: Math.max(lens, height * frame.scale) } }];
  });
  const hits = hitsFor(spots, frame);
  const places = spots.map(({ id: seat, x, y }): PuzzlePlace => {
    const id = ownerOf(seat);
    return {
      id: seat, x, y, hit: hits.get(seat)!, label: nameOf(id),
      look: isOcean(id) ? (view, isHinted) => <span className="mp-buoy" data-view={view} data-hint={isHinted || undefined} style={{ width: lens, height: lens }} />
        : isSmall(id) ? (view, isHinted) => <Window size={lens} view={view} isHinted={isHinted}><Hole map={map} id={id} paint={colours ? paint(id) : undefined} /></Window>
        : undefined,
    };
  });

  const pieces = ids.map((id): PuzzlePiece => ({
    id, label: nameOf(id), homes: isOcean(id) ? OCEANS[id].map((_, i) => seatOf(id, i)) : [seatOf(id)],
    look: shapes ? (
      <>
        <span className="mp-piece-picture">{picture(id)}</span>
        <FitText className="mp-piece-name">{nameOf(id)}</FitText>
      </>
    ) : (
      <span className="mp-tag" data-town={capitals || undefined}>
        <FitText className="mp-tag-name">{nameOf(id)}</FitText>
      </span>
    ),
  }));

  return (
    <Puzzle
      env={env} api={api} table={table} pieces={pieces} places={places} isFirst={isFirst}
      kind={shapes ? 'land' : 'name'}
      board={{ map, paint, colours, isArriving: !env.reducedMotion }}
      look={(settled, glows) => (id) => (settled.has(id) ? 'full' : glows.includes(seatOf(id)) ? 'glow' : ids.includes(id) ? 'hole' : 'rest')}
      settledLook={(id) => {
        if (isRound(id)) return { look: <span className="mp-drop">{picture(id)}</span>, box: { x: -lens / 2, y: -lens / 2, width: lens, height: lens } };
        if (isSmall(id)) return { look: <Window size={lens} isFull><LandPiece map={map} id={id} paint={paint(id)} /></Window>, box: { x: -lens / 2, y: -lens / 2, width: lens, height: lens } };
        const thick = 4 / frame.scale;
        const { x, y, width, height } = roomAround(land(id).box, thick);
        const spot = spots.find((one) => one.id === seatOf(id))!;
        const corner = at([x, y]);
        const box = { x: corner.x - spot.x, y: corner.y - spot.y, width: width * frame.scale, height: height * frame.scale };
        return { look: <LandPiece map={map} id={id} paint={paint(id)} box={{ x, y, width, height }} thick={thick} className="mp-land-piece" />, box };
      }}
      over={(settled, last) => {
        const named = spots.filter(({ id }) => settled.has(ownerOf(id)));
        const wishes = named.map(({ id: seat, x, y }) => {
          const id = ownerOf(seat);
          const isSign = isSmall(id) || isRound(id);
          const [width, height] = isSign ? [lens, lens] : [land(id).box.width * frame.scale, land(id).box.height * frame.scale];
          // A name must not cover all of its land.
          return { id: seat, text: nameOf(id), x, y, away: height / 2 + 2, isBeside: isSign || (width < font * 6 && height < font * 2.6) };
        });
        const labels = labelsFor(wishes, frame, font, spots.filter(({ id }) => isSmall(ownerOf(id)) || isRound(ownerOf(id))).map(({ x, y }) => ({ x, y, r: lens / 2 })));
        return <Labels labels={labels} font={font} tone={(id) => (isOcean(ownerOf(id)) ? 'sea' : undefined)} fresh={last && seatOf(last)} />;
      }}
      tellPiece={(id) => void api.say(words.inSentence(map, id, capitals))}
      tellPlace={(place) => void api.say(words.spoken(S.thatIs, { name: words.inSentence(map, ownerOf(place), capitals) }))}
      tellRight={(id) => told(api.say(words.spoken(S.isHere, { name: words.inSentence(map, id, capitals) })), env.speed)}
    />
  );
}
