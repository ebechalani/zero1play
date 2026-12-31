// One round as the stage and the worksheet need it: the pieces, the places they belong to, and the look.
import { createRng } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import { faceOf, figure, paintsOf, type Face } from './figures.ts';
import { formOf, keyOfBlock, type Colour, type Piece } from './forms.ts';
import { boxAround, isSamePlace, looksSame, SET, wrap, type Box, type Placed, type Pose } from './geometry.ts';
import type { TangramRound } from './logic.ts';
import { PICTURE } from './pictures.ts';
import { KIND_NAMES, NAMES, SHAPE_NAMES } from './strings.ts';

/** What can be moved. */
export interface Part {
  id: string;
  name: Phrase;
  piece: Piece;
  paint: Colour;
  /** How it lies in the tray when the round begins. */
  start: Pick<Pose, 'turn' | 'flip'>;
}
/** Where a piece belongs. The places of a tangram are one way to fill the figure, and any other one is as good. */
export interface Place extends Pose {
  piece: Piece;
  /** The colour of its piece once the picture is finished. */
  paint: Colour;
}

export interface Puzzle {
  name: Phrase;
  parts: Part[];
  /** What lies at the bottom comes first. */
  places: Place[];
  /** The places that can be seen on the board. */
  lines: number[];
  coloured: boolean;
  /** Pieces can lie anywhere and be turned. Otherwise each one goes to a place that can be seen. */
  isFree: boolean;
  box: Box;
  face: Face;
}

/** On the way to the finished figure every piece has a colour of its own. */
const COLOURS: readonly Colour[] = ['blue', 'coral', 'leaf', 'turquoise', 'orange', 'yellow', 'purple'];
const STILL = { turn: 0, flip: false };

export function puzzleOf(round: TangramRound): Puzzle {
  const { parts, places } = round.mode === 'first' ? simple(round) : seven(round);
  const isFree = round.mode === 'tangram' && (round.lines.length < SET.length || round.flipped || round.turns.some((turn) => turn !== 0));
  return {
    name: NAMES[round.figure],
    parts,
    places,
    lines: round.mode === 'first' ? places.map((_, i) => i) : round.lines,
    coloured: round.mode === 'first' && round.coloured,
    isFree,
    box: boxAround(places.map((place) => [formOf(place.piece, place).box, place])),
    face: round.mode === 'first' ? PICTURE[round.figure].face : faceOf(round.figure),
  };
}

function seven({ figure: id, turns, flipped }: Extract<TangramRound, { mode: 'tangram' }>) {
  const paints = paintsOf(id);
  const places = figure(id).map(({ kind, ...pose }, i): Place => ({ ...pose, piece: { kind }, paint: paints[i] }));
  const parts = SET.map((kind, i): Part => {
    const { turn, flip } = places[i];
    return { id: `piece-${i}`, name: KIND_NAMES[kind], piece: { kind }, paint: COLOURS[i], start: { turn: wrap(turn + turns[i]), flip: flip !== (flipped && kind === 'slant') } };
  });
  return { parts, places };
}

function simple({ figure: id, strangers, seed }: Extract<TangramRound, { mode: 'first' }>) {
  const rng = createRng(seed);
  const { blocks } = PICTURE[id];
  const places = blocks.map((block): Place => ({ x: block.x, y: block.y, ...STILL, piece: { block }, paint: block.paint }));
  // A stranger comes from another picture, and its shape can be told from all that belong here.
  const others = Object.values(PICTURE).flatMap((picture) => picture.blocks);
  const odd: typeof blocks = [];
  for (const block of rng.shuffle(others)) {
    if (odd.length < strangers && [...blocks, ...odd].every((known) => isOther(block, known)) && Math.max(block.width, block.height) < 3) odd.push(block);
  }
  const part = (id: string, block: (typeof blocks)[number]): Part => ({ id, name: SHAPE_NAMES[block.shape], piece: { block }, paint: block.paint, start: STILL });
  return { places, parts: rng.shuffle([...blocks.map((block, i) => part(`piece-${i}`, block)), ...odd.map((block, i) => part(`stranger-${i}`, block))]) };
}
type Sized = (typeof PICTURE)['bear']['blocks'][number];
/** Another shape, looking elsewhere, or clearly bigger or smaller. */
const isOther = (one: Sized, other: Sized) =>
  one.shape !== other.shape || (one.shape !== 'circle' && one.turn !== other.turn) || Math.max(one.width / other.width, other.width / one.width, one.height / other.height, other.height / one.height) > 1.35;

/** Whether a piece fits into a place the way it is turned now. */
export function matches({ kind, block }: Piece, pose: Pick<Pose, 'turn' | 'flip'>, place: Place): boolean {
  if (kind) return place.piece.kind === kind && looksSame(kind, pose, place);
  return place.piece.block !== undefined && keyOfBlock(block) === keyOfBlock(place.piece.block);
}

/** A piece of the tangram with its place, for everything that measures. */
export const placed = ({ kind }: Piece, { x, y, turn, flip }: Pose): Placed => ({ kind: kind!, x, y, turn, flip });
export const covers = (piece: Piece, pose: Pose, place: Place) => isSamePlace(placed(piece, pose), placed(place.piece, place));
