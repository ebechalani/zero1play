import { describe, expect, it } from 'vitest';
import { AT_REST, step, type DragAction, type DragState, type Step } from './machine.ts';

const at = (x: number, y = 0) => ({ x, y });
const press = (pieceId: string, pointerId = 1, time = 0): DragAction => ({ type: 'press', pointerId, pieceId, at: at(0), time });
const move = (x: number, pointerId = 1): DragAction => ({ type: 'move', pointerId, at: at(x) });
const release = (time = 1000, pointerId = 1): DragAction => ({ type: 'release', pointerId, time });

/** Plays actions one after the other and collects what left the hand. */
function play(...actions: DragAction[]): { state: DragState; released: NonNullable<Step['released']>[] } {
  let state = AT_REST;
  const released = [];
  for (const action of actions) {
    const next = step(state, action);
    state = next.state;
    if (next.released) released.push(next.released);
  }
  return { state, released };
}

describe('dragging', () => {
  it('starts only when the finger really moves', () => {
    expect(play(press('cow'), move(5)).state).toMatchObject({ inHand: null, finger: { moving: false } });
    expect(play(press('cow'), move(5), move(12)).state).toMatchObject({ inHand: 'cow', finger: { moving: true, at: at(12) } });
  });

  it('drops the piece on the target below it', () => {
    const { state, released } = play(press('cow'), move(50), { type: 'aim', targetId: 'farm' }, move(60), release());
    expect(state).toBe(AT_REST);
    expect(released).toEqual([{ pieceId: 'cow', targetId: 'farm' }]);
  });

  it('sends the piece home when there is nothing below it', () => {
    expect(play(press('cow'), move(50), { type: 'aim', targetId: 'farm' }, { type: 'aim', targetId: null }, release()).released).toEqual([{ pieceId: 'cow', targetId: null }]);
  });

  it('ignores a second finger, whatever it does', () => {
    const { state, released } = play(press('cow'), move(50), press('hen', 2), move(400, 2), release(1000, 2), { type: 'cancel', pointerId: 2 }, { type: 'take', pieceId: 'hen' }, { type: 'place', targetId: 'farm' });
    expect(state).toMatchObject({ inHand: 'cow', finger: { pointerId: 1, at: at(50) } });
    expect(released).toEqual([]);
  });

  it('sends the piece home when the browser cancels the finger or the game is paused', () => {
    for (const cancel of [{ type: 'cancel', pointerId: 1 }, { type: 'cancel' }] as const) {
      const { state, released } = play(press('cow'), move(50), { type: 'aim', targetId: 'farm' }, cancel);
      expect(state).toBe(AT_REST);
      expect(released).toEqual([{ pieceId: 'cow', targetId: null }]);
    }
  });

  it('counts a quick wobble as a tap, even next to a target', () => {
    const { state, released } = play(press('cow'), move(15), { type: 'aim', targetId: 'farm' }, release(120));
    expect(state).toEqual({ inHand: 'cow', finger: null, over: null });
    expect(released).toEqual([]);
    // The same way, but slowly, was meant as a drag.
    expect(play(press('cow'), move(15), { type: 'aim', targetId: 'farm' }, release(400)).released).toEqual([{ pieceId: 'cow', targetId: 'farm' }]);
  });

  it('is patient with fingers that press for long', () => {
    expect(play(press('cow'), move(15), release(500)).state).toEqual({ inHand: 'cow', finger: null, over: null });
    expect(play(press('cow'), move(15), release(900)).released).toEqual([{ pieceId: 'cow', targetId: null }]);
  });

  it('puts a piece back that was taken before, also with a wobbly tap', () => {
    const { state, released } = play({ type: 'take', pieceId: 'cow' }, press('cow'), move(15), { type: 'aim', targetId: 'farm' }, release(120));
    expect(state).toBe(AT_REST);
    expect(released).toEqual([{ pieceId: 'cow', targetId: null }]);
  });
});

describe('taking and placing', () => {
  it('needs two taps', () => {
    const taken = play(press('cow'), release(80), { type: 'take', pieceId: 'cow' });
    expect(taken.state).toEqual({ inHand: 'cow', finger: null, over: null });
    expect(taken.released).toEqual([]);
    const placed = play({ type: 'take', pieceId: 'cow' }, { type: 'aim', targetId: 'farm' }, { type: 'place', targetId: 'farm' });
    expect(placed.state).toBe(AT_REST);
    expect(placed.released).toEqual([{ pieceId: 'cow', targetId: 'farm' }]);
  });

  it('puts a piece back when it is tapped again or on request', () => {
    expect(play({ type: 'take', pieceId: 'cow' }, { type: 'take', pieceId: 'cow' })).toEqual({ state: AT_REST, released: [{ pieceId: 'cow', targetId: null }] });
    expect(play({ type: 'take', pieceId: 'cow' }, { type: 'putBack' })).toEqual({ state: AT_REST, released: [{ pieceId: 'cow', targetId: null }] });
  });

  it('changes hands when another piece is tapped or dragged', () => {
    const tapped = play({ type: 'take', pieceId: 'cow' }, { type: 'take', pieceId: 'hen' });
    expect(tapped).toEqual({ state: { inHand: 'hen', finger: null, over: null }, released: [{ pieceId: 'cow', targetId: null }] });
    const dragged = play({ type: 'take', pieceId: 'cow' }, press('hen'), move(50));
    expect(dragged.state).toMatchObject({ inHand: 'hen', finger: { pieceId: 'hen' } });
    expect(dragged.released).toEqual([{ pieceId: 'cow', targetId: null }]);
  });

  it('lets a piece that is in hand be dragged as well', () => {
    const { state, released } = play({ type: 'take', pieceId: 'cow' }, press('cow'), move(50));
    expect(state).toMatchObject({ inHand: 'cow', finger: { moving: true } });
    expect(released).toEqual([]);
  });

  it('keeps the piece in hand when a finger only touches it', () => {
    expect(play({ type: 'take', pieceId: 'cow' }, press('cow'), { type: 'cancel', pointerId: 1 }).state).toEqual({ inHand: 'cow', finger: null, over: null });
  });

  it('does nothing without a piece in hand', () => {
    for (const action of [{ type: 'place', targetId: 'farm' }, { type: 'putBack' }, { type: 'aim', targetId: 'farm' }, { type: 'cancel' }, release(), move(9)] as DragAction[]) {
      expect(play(action)).toEqual({ state: AT_REST, released: [] });
    }
  });

  it('forgets a piece that disappears', () => {
    expect(play({ type: 'take', pieceId: 'cow' }, { type: 'gone', pieceId: 'cow' })).toEqual({ state: AT_REST, released: [] });
    expect(play(press('cow'), move(50), { type: 'gone', pieceId: 'cow' })).toEqual({ state: AT_REST, released: [] });
    expect(play({ type: 'take', pieceId: 'cow' }, { type: 'gone', pieceId: 'hen' }).state.inHand).toBe('cow');
  });
});
