import { describe, expect, it } from 'vitest';
import type { DragRound } from './logic.ts';
import { exchange } from './twins.ts';

const ROUND: DragRound = {
  mode: 'shadow',
  targets: ['earth', 'coin'].map((id) => ({ id: `t:${id}`, resourceId: id })),
  pieces: [['earth', 't:earth'], ['coin', 't:coin'], ['ball', null]].map(([id, targetId]) => ({ id: `p:${id}`, resourceId: id!, targetId: targetId ?? null })),
};
const placesIn = ({ pieces }: DragRound) => Object.fromEntries(pieces.map(({ resourceId, targetId }) => [resourceId, targetId]));

describe('drag-drop: things with the same shadow', () => {
  it('change their places', () => {
    expect(placesIn(exchange(ROUND, 'p:coin', 't:earth'))).toEqual({ earth: 't:coin', coin: 't:earth', ball: null });
  });

  it('also when one of them had none', () => {
    const round = exchange(ROUND, 'p:ball', 't:coin');
    expect(placesIn(round)).toEqual({ earth: 't:earth', coin: null, ball: 't:coin' });
    // Whoever has none now may still take the last one.
    expect(placesIn(exchange(round, 'p:coin', 't:earth'))).toEqual({ earth: null, coin: 't:earth', ball: 't:coin' });
  });
});
