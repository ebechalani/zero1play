import { describe, expect, it } from 'vitest';
import { helpWith, isAside } from './help.ts';
import type { DragRound } from './logic.ts';

const THINGS = ['cow', 'hen', 'bee', 'owl', 'cat', 'dog', 'pig', 'fox'];
/** `count` pictures with their shadows, and two pictures that fit nowhere. */
const roundOf = (count: number): DragRound => {
  const things = THINGS.slice(0, count);
  return {
    mode: 'shadow',
    targets: things.toReversed().map((id) => ({ id: `t:${id}`, resourceId: id })),
    pieces: [...things.map((id) => ({ id: `p:${id}`, resourceId: id, targetId: `t:${id}` })), ...['sun', 'car'].map((id) => ({ id: `p:${id}`, resourceId: id, targetId: null }))],
  };
};

describe('drag-drop: hints', () => {
  const round = roundOf(4);

  it('leave everything as it is while nobody asks', () => {
    const { pieceId, placesFor } = helpWith(round, ['p:cow'], 0, 'p:hen');
    expect(pieceId).toBeUndefined();
    expect(placesFor('p:hen')).toEqual(['t:owl', 't:bee', 't:hen']);
    // A picture that fits nowhere may be tried everywhere.
    expect(placesFor('p:sun')).toEqual(['t:owl', 't:bee', 't:hen']);
  });

  it('are about the piece that was touched last', () => {
    expect(helpWith(round, [], 1, 'p:bee').pieceId).toBe('p:bee');
    // It has found its place, it never had one, or nothing was touched yet.
    for (const [found, inMind] of [[['p:bee'], 'p:bee'], [[], 'p:sun'], [[], null]] as const) expect(helpWith(round, found, 1, inMind).pieceId).toBe('p:cow');
  });

  it.each([2, 3, 4, 8])('leave two places first and then the right one, with %i pictures', (count) => {
    const round = roundOf(count);
    // From the first piece to the last one.
    for (let done = 0; done < count; done++) {
      const found = round.pieces.slice(0, done).map(({ id }) => id);
      for (const { id, targetId } of round.pieces.slice(done, count)) {
        const two = helpWith(round, found, 1, id).placesFor(id);
        expect(two).toContain(targetId);
        expect(two).toHaveLength(Math.min(2, count - done));
        expect(helpWith(round, found, 2, id).placesFor(id)).toEqual([targetId]);
      }
    }
  });

  it('do not always leave the neighbour on the same side', () => {
    const steps = roundOf(8).pieces.slice(0, 8).map(({ id, targetId }) => {
      const open = roundOf(8).targets.map((target) => target.id);
      const other = helpWith(roundOf(8), [], 1, id).placesFor(id).find((place) => place !== targetId)!;
      return (open.indexOf(other) - open.indexOf(targetId!) + 8) % 8;
    });
    expect(new Set(steps)).toEqual(new Set([1, 7]));
  });

  it('put a picture aside that fits nowhere', () => {
    const [cow, sun] = ['p:cow', 'p:sun'].map((id) => round.pieces.find((piece) => piece.id === id)!);
    // One try is a good idea. After the second one it would only be a search for something that is not there.
    expect([[], ['p:sun'], ['p:sun', 'p:sun']].map((missed) => isAside(sun, 0, missed))).toEqual([false, false, true]);
    expect(isAside(sun, 1, [])).toBe(true);
    expect(isAside(cow, 2, ['p:cow', 'p:cow'])).toBe(false);
  });

  it('are over when everything is done', () => {
    expect(helpWith(round, round.pieces.map(({ id }) => id), 2, null).pieceId).toBeUndefined();
  });
});
