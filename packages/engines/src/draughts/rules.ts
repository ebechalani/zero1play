// The rules of draughts, in two forms. `simple`: men move and take ahead, a king moves one square in
// every direction. `flying`: men take backwards as well, kings fly, and the most has to be taken.
import { other, type Rules, type Side } from '../kit/match/rules.ts';
import { AHEAD, ALL_WAYS, EMPTY, isKing, isOf, letterOf, RAYS, rowOf, sideOf, type Cells, type Size } from './board.ts';

export interface DraughtsState {
  cells: Cells;
  turn: Side;
  /** So many moves in a row were made by kings that took nothing. */
  quiet: number;
  /** What the last move took, in this order, and whether it made a king. For the eye: the rules do not ask. */
  gone: string;
  isCrowned: boolean;
}
export const beginningWith = (cells: Cells, turn: Side): DraughtsState => ({ cells, turn, quiet: 0, gone: '', isCrowned: false });
/** A whole move, with everything it takes on its way. */
export interface DraughtsMove {
  from: number;
  /** Every square where the piece comes down. */
  path: number[];
  /** The piece that is taken before each of them. Empty when it only walks. */
  took: number[];
}
export interface Variant {
  size: Size;
  form: 'simple' | 'flying';
  /** Whoever can take has to. */
  mustTake: boolean;
}

export const QUIET_LIMIT = 40;
/** A king is worth so much more than a man, which is 100. */
const KING = { simple: 150, flying: 280 } as const;

const isLastRow = (size: Size, side: Side, at: number) => rowOf(size, at) === (side === 0 ? 0 : size - 1);

/** Everything a piece can take from its square, each time to the end. What it has taken stays in the way until it has arrived. */
function takingsFrom({ size, form }: Variant, cells: Cells, from: number, found: DraughtsMove[]) {
  const letter = cells[from]!;
  const side = sideOf(letter);
  const king = isKing(letter);
  const rays = RAYS[size];
  const ways = king || form === 'flying' ? ALL_WAYS : AHEAD[side];
  const flies = king && form === 'flying';
  const [path, took]: [number[], number[]] = [[], []];
  const isFree = (at: number) => at === from || cells[at] === EMPTY;
  const go = (at: number) => {
    let isEnd = true;
    // A man that reaches the last row gets its crown, and that is the end of the move.
    if (form === 'flying' || king || path.length === 0 || !isLastRow(size, side, at)) {
      for (const way of ways) {
        const ray = rays[at]![way]!;
        let i = 0;
        if (flies) while (i < ray.length && isFree(ray[i]!)) i++;
        const victim = ray[i];
        if (victim === undefined || isFree(victim) || sideOf(cells[victim]!) === side || took.includes(victim)) continue;
        for (let j = i + 1; j < ray.length && isFree(ray[j]!); j++) {
          isEnd = false;
          path.push(ray[j]!);
          took.push(victim);
          go(ray[j]!);
          path.pop();
          took.pop();
          if (!flies) break;
        }
      }
    }
    if (isEnd && path.length > 0) found.push({ from, path: [...path], took: [...took] });
  };
  go(from);
}

function stepsFrom({ size, form }: Variant, cells: Cells, from: number, found: DraughtsMove[]) {
  const letter = cells[from]!;
  const king = isKing(letter);
  for (const way of king ? ALL_WAYS : AHEAD[sideOf(letter)]) {
    for (const to of RAYS[size][from]![way]!) {
      if (cells[to] !== EMPTY) break;
      found.push({ from, path: [to], took: [] });
      if (!king || form !== 'flying') break;
    }
  }
}

function movesOf(variant: Variant, { cells, turn }: DraughtsState): DraughtsMove[] {
  const [takings, steps]: [DraughtsMove[], DraughtsMove[]] = [[], []];
  for (let at = 0; at < cells.length; at++) if (isOf(cells[at]!, turn)) takingsFrom(variant, cells, at, takings);
  // The search looks at the biggest ones first.
  takings.sort((one, two) => two.took.length - one.took.length);
  if (takings.length > 0 && variant.mustTake) {
    return variant.form === 'flying' ? takings.filter(({ took }) => took.length === takings[0]!.took.length) : takings;
  }
  for (let at = 0; at < cells.length; at++) if (isOf(cells[at]!, turn)) stepsFrom(variant, cells, at, steps);
  return [...takings, ...steps];
}

function applyTo(size: Size, cells: Cells, { from, path, took }: DraughtsMove): Cells {
  const next = [...cells];
  const letter = next[from]!;
  const to = path.at(-1)!;
  next[from] = EMPTY;
  for (const at of took) next[at] = EMPTY;
  next[to] = isLastRow(size, sideOf(letter), to) ? letterOf(sideOf(letter), true) : letter;
  return next.join('');
}

/** How good a position looks for side 0. */
function worthOf({ size, form }: Variant, cells: Cells): number {
  let [score, pieces, lead] = [0, 0, 0];
  for (let at = 0; at < cells.length; at++) {
    const letter = cells[at]!;
    if (letter === EMPTY) continue;
    const side = sideOf(letter);
    const sign = side === 0 ? 1 : -1;
    const row = rowOf(size, at);
    const ahead = side === 0 ? size - 1 - row : row;
    const isInside = at % (size / 2) > 0 && at % (size / 2) < size / 2 - 1;
    pieces++;
    lead += sign * (isKing(letter) ? KING[form] : 100);
    // Men are worth more on their way to a crown, and at home as long as they keep others from one.
    score += sign * (isKing(letter) ? (isInside ? 8 : 0) : ahead === 0 ? 9 : ahead * 2 + (isInside ? 3 : 0));
  }
  // Whoever is ahead likes to change one piece for another.
  return score + lead + (lead * 4) / Math.max(1, pieces);
}

export type DraughtsRules = Required<Rules<DraughtsState, DraughtsMove>>;

export function draughtsRules(variant: Variant): DraughtsRules {
  // The search asks for the outcome of a position and then for its moves, so the last answer is kept.
  let [asked, answer]: [DraughtsState | null, DraughtsMove[]] = [null, []];
  const moves = (state: DraughtsState) => {
    if (asked !== state) [asked, answer] = [state, movesOf(variant, state)];
    return answer;
  };
  return {
    turn: ({ turn }) => turn,
    moves,
    play({ cells, turn, quiet }, move) {
      const next = applyTo(variant.size, cells, move);
      const wasKing = isKing(cells[move.from]!);
      return {
        cells: next,
        turn: other(turn),
        quiet: move.took.length === 0 && wasKing ? quiet + 1 : 0,
        gone: move.took.map((at) => cells[at]).join(''),
        isCrowned: !wasKing && isKing(next[move.path.at(-1)!]!),
      };
    },
    // Whoever cannot move has lost, with or without pieces.
    outcome: (state) => (moves(state).length === 0 ? other(state.turn) : state.quiet >= QUIET_LIMIT ? 'draw' : null),
    judge: ({ cells }, side) => (side === 0 ? 1 : -1) * worthOf(variant, cells),
    key: ({ cells, turn }) => cells + turn,
    isLoud: (_, { took }) => took.length > 0,
  };
}
