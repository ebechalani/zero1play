import { describe, expect, it } from 'vitest';
import { activeMember, addPoints, afterRound, backTo, drawTurn, groupOf, NOBODY, passTurn, splitNames, type Group } from './group.ts';

const group = (...names: string[]): Group => ({ ...NOBODY, members: groupOf(names) });

describe('group', () => {
  it('reads names in all languages, and leaves out empty ones', () => {
    expect(splitNames('Maya, Karim;  Léa\nسامي، نور')).toEqual(['Maya', 'Karim', 'Léa', 'سامي', 'نور']);
    expect(groupOf([' Maya ', '', '   ']).map(({ name }) => name)).toEqual(['Maya']);
  });

  it('gives everybody a turn, again and again', () => {
    let current = group('A', 'B', 'C');
    const turns = Array.from({ length: 4 }, () => {
      const name = activeMember(current)?.name;
      current = passTurn(current);
      return name;
    });
    expect(turns).toEqual(['A', 'B', 'C', 'A']);
    expect(activeMember(passTurn(group('A', 'B'), -1))?.name).toBe('B');
  });

  it('never draws the same one twice in a row', () => {
    for (const random of [0, 0.3, 0.6, 0.999]) expect(drawTurn(group('A', 'B', 'C'), () => random).turn).not.toBe(0);
    expect(drawTurn(group('A')).turn).toBe(0);
  });

  it('gives a point for a solved round only, and only when points are on', () => {
    const start = group('A', 'B');
    const solved = afterRound(start, true);
    expect(solved.members.map(({ points }) => points)).toEqual([1, 0]);
    expect(solved.turn).toBe(1);
    expect(afterRound(start, false).members[0].points).toBe(0);
    expect(afterRound({ ...start, scoring: false }, true).members[0].points).toBe(0);
    expect(afterRound({ ...start, autoTurn: false }, true).turn).toBe(0);
  });

  it('never goes below zero, and can start again with the points of that moment', () => {
    const start = group('A', 'B');
    expect(addPoints(start, 'm0', -1).members[0].points).toBe(0);
    const earlier = addPoints(start, 'm1', 3);
    expect(backTo(earlier, passTurn(addPoints(earlier, 'm0', 2)))).toEqual(earlier);
    expect(backTo(NOBODY, earlier)).toEqual(start);
  });

  it('copes with nobody', () => {
    expect(activeMember(NOBODY)).toBeUndefined();
    expect(afterRound(NOBODY, true)).toEqual(NOBODY);
  });
});
