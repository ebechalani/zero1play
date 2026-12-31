// Which place may have which colour. Colours are numbers from 1, and 0 is a place without paint.

/** For every place the numbers of its neighbours. */
export type Neighbours = readonly (readonly number[])[];
export type Paints = readonly number[];

/** Pairs of places that touch, with the same paint on both. */
export const twins = (neighbours: Neighbours, paints: Paints): [number, number][] =>
  neighbours.flatMap((others, a) => (paints[a] ? others.filter((b) => b > a && paints[b] === paints[a]).map((b): [number, number] => [a, b]) : []));

export const isFinished = (neighbours: Neighbours, paints: Paints) => paints.every(Boolean) && twins(neighbours, paints).length === 0;

/** The colours that no neighbour has. */
export const possible = (neighbours: Neighbours, paints: Paints, place: number, colours: number): number[] =>
  Array.from({ length: colours }, (_, i) => i + 1).filter((colour) => neighbours[place]!.every((other) => paints[other] !== colour));

/**
 * The solution that changes as little as possible of what is painted already. Null when the colours are not
 * enough. Always goes on with the place that has the fewest colours left, so that a dead end shows early.
 */
export function nearestSolution(neighbours: Neighbours, paints: Paints, colours: number): number[] | null {
  const found: number[] = neighbours.map(() => 0);
  let best: number[] | null = null;
  let fewest = Infinity;
  const go = (left: number, used: number, changes: number) => {
    if (changes >= fewest) return;
    if (left === 0) {
      [best, fewest] = [[...found], changes];
      return;
    }
    let place = -1;
    let choices: number[] = [];
    let urgency = Infinity;
    for (let i = 0; i < found.length; i++) {
      if (found[i]) continue;
      const free = possible(neighbours, found, i, colours);
      // Among equals, those that are painted come first: they decide how much has to change.
      const score = free.length * 100 - (paints[i] ? 50 : 0) - neighbours[i]!.length;
      if (score < urgency) [place, choices, urgency] = [i, free, score];
    }
    const wish = paints[place]!;
    // Colours that nobody has used yet are all the same, as long as nothing is painted.
    const isFree = paints.every((paint) => !paint);
    const order = [...choices.filter((colour) => colour === wish), ...choices.filter((colour) => colour !== wish && (!isFree || colour <= used + 1))];
    for (const colour of order) {
      found[place] = colour;
      go(left - 1, Math.max(used, colour), changes + (wish && colour !== wish ? 1 : 0));
      found[place] = 0;
      if (fewest === 0) return;
    }
  };
  go(found.length, 0, 0);
  return best;
}

/** The smallest number of colours that is enough. */
export function coloursNeeded(neighbours: Neighbours): number {
  const nothing = neighbours.map(() => 0);
  let colours = 1;
  while (!nearestSolution(neighbours, nothing, colours)) colours += 1;
  return colours;
}

/** The colours that can stay at a place while everything else that is painted stays, too. Others lead into a dead end. */
export const lasting = (neighbours: Neighbours, paints: Paints, place: number, colours: number): number[] =>
  possible(neighbours, paints, place, colours).filter((colour) => {
    const tried = paints.map((paint, i) => (i === place ? colour : paint));
    return nearestSolution(neighbours, tried, colours)?.every((goal, i) => !tried[i] || goal === tried[i]);
  });

export interface Help {
  place: number;
  colour: number;
  /** Neighbours whose paint has to go as well, because it would be the same. */
  wipe: number[];
}

/**
 * The next good step. First what stands in the way of every solution, and there first what everybody can see:
 * twins side by side. Otherwise the empty place with the fewest colours left.
 */
export function nextStep(neighbours: Neighbours, paints: Paints, colours: number): Help | null {
  const goal = nearestSolution(neighbours, paints, colours);
  if (!goal) return null;
  const step = (place: number): Help => ({ place, colour: goal[place]!, wipe: neighbours[place]!.filter((other) => paints[other] === goal[place]) });
  const inTrouble = new Set(twins(neighbours, paints).flat());
  const mistaken = goal.flatMap((colour, i) => (paints[i] && paints[i] !== colour ? [step(i)] : []));
  if (mistaken.length > 0) return mistaken.sort((a, b) => a.wipe.length - b.wipe.length || Number(inTrouble.has(b.place)) - Number(inTrouble.has(a.place)))[0]!;
  const empty = goal.flatMap((_, i) => (paints[i] ? [] : [i]));
  if (empty.length === 0) return null;
  const left = (i: number) => possible(neighbours, paints, i, colours).length;
  return step(empty.sort((a, b) => left(a) - left(b) || neighbours[b]!.length - neighbours[a]!.length)[0]!);
}
