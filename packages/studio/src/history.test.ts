import { describe, expect, it } from 'vitest';
import { addStep, startHistory, stepBack, stepForward } from './history.ts';

describe('undo and redo', () => {
  it('goes back and forth', () => {
    let state = addStep(addStep(startHistory('a'), 'b', null, 0), 'c', null, 1);
    state = stepBack(state);
    expect(state.present).toBe('b');
    state = stepBack(state);
    expect(state.present).toBe('a');
    expect(stepBack(state)).toBe(state);
    state = stepForward(stepForward(state));
    expect(state.present).toBe('c');
    expect(stepForward(state)).toBe(state);
  });

  it('forgets the way forward after a new change', () => {
    const state = addStep(stepBack(addStep(startHistory(1), 2, null, 0)), 3, null, 1);
    expect(state).toMatchObject({ past: [1], present: 3, future: [] });
  });

  it('joins what was typed in one go', () => {
    let state = startHistory('');
    for (const [index, text] of ['T', 'Te', 'Tes', 'Test'].entries()) state = addStep(state, text, 'title', index * 200);
    expect(state.past).toEqual(['']);
    // After a pause, or for something else, a new step begins.
    state = addStep(state, 'Tests', 'title', 5000);
    state = addStep(state, 'Tests!', 'level', 5001);
    expect(state.past).toEqual(['', 'Test', 'Tests']);
    // After going back, typing never changes an older step.
    state = addStep(stepBack(state), 'Tests?', 'level', 5002);
    expect(state.past).toEqual(['', 'Test', 'Tests']);
  });

  it('keeps the last hundred steps', () => {
    let state = startHistory(0);
    for (let i = 1; i <= 150; i++) state = addStep(state, i, null, i);
    expect(state.past).toHaveLength(100);
    expect(state.past[0]).toBe(50);
  });

  it('ignores a change to the same value', () => {
    const state = startHistory('a');
    expect(addStep(state, 'a', null, 0)).toBe(state);
  });
});
