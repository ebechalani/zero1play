// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChoices, type ChoicesOptions } from './useChoices.ts';

const ids = ['cow', 'sheep', 'horse', 'duck'];
const tile = {} as HTMLElement;

function play(first: Partial<ChoicesOptions['env']> = {}, options: Partial<ChoicesOptions> = {}) {
  const api = { attempt: vi.fn(), complete: vi.fn(), sparkle: vi.fn() };
  const calm = { hint: 0, reveal: false, paused: false, speed: 1 };
  const { result, rerender } = renderHook((env: ChoicesOptions['env']) => useChoices({ env, api, ids, answerId: 'sheep', ...options }), { initialProps: { ...calm, ...first } });
  return {
    api,
    choose: (id: string) => act(() => result.current.choose(id, tile)),
    show: (env: Partial<ChoicesOptions['env']>) => rerender({ ...calm, ...env }),
    states: () => ids.map((id) => result.current.stateOf(id)),
  };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('useChoices', () => {
  it('says "not this one" for a moment and lets the child try again', () => {
    const game = play();
    game.choose('cow');
    expect(game.api.attempt).toHaveBeenLastCalledWith({ question: 'sheep', correct: false, resourceId: undefined });
    expect(game.states()).toEqual(['retry', 'idle', 'idle', 'idle']);
    act(() => void vi.advanceTimersByTime(2000));
    expect(game.states()).toEqual(['idle', 'idle', 'idle', 'idle']);
    expect(game.api.complete).not.toHaveBeenCalled();
  });

  it('completes the round once, however often the answer is pressed', () => {
    const game = play();
    game.choose('sheep');
    game.choose('sheep');
    game.choose('cow');
    expect(game.api.attempt).toHaveBeenCalledTimes(1);
    expect(game.api.complete).toHaveBeenCalledTimes(1);
    expect(game.api.sparkle).toHaveBeenCalledWith(tile);
    expect(game.states()).toEqual(['disabled', 'correct', 'disabled', 'disabled']);
  });

  it('leaves the end of the round to the game when there is more than one question', () => {
    const onRight = vi.fn();
    const game = play({}, { onRight, question: 'gap-2', resourceId: 'sheep' });
    game.choose('sheep');
    expect(game.api.attempt).toHaveBeenCalledWith({ question: 'gap-2', correct: true, resourceId: 'sheep' });
    expect(onRight).toHaveBeenCalledTimes(1);
    expect(game.api.complete).not.toHaveBeenCalled();
  });

  it('narrows down with the first hint and shows the answer with the second', () => {
    const game = play({ hint: 1 });
    expect(game.states()).toEqual(['hint', 'hint', 'idle', 'idle']);
    game.show({ hint: 2 });
    expect(game.states()).toEqual(['idle', 'hint', 'idle', 'idle']);
  });

  it('lets no piece glow that turned out to be wrong', () => {
    const game = play();
    game.choose('cow');
    act(() => void vi.advanceTimersByTime(2000));
    game.show({ hint: 1 });
    expect(game.states()).toEqual(['idle', 'hint', 'hint', 'idle']);
    game.choose('horse');
    act(() => void vi.advanceTimersByTime(2000));
    expect(game.states()).toEqual(['idle', 'hint', 'idle', 'idle']);
  });

  it('gives only the answer away when there are two pieces', () => {
    expect(play({ hint: 1 }, { ids: ['cow', 'sheep'] }).states().slice(0, 2)).toEqual(['idle', 'hint']);
  });

  it('ignores the child while the game is paused or shows the answer', () => {
    const game = play({ paused: true });
    game.choose('sheep');
    game.show({ reveal: true });
    game.choose('sheep');
    expect(game.api.attempt).not.toHaveBeenCalled();
    expect(game.states()).toEqual(['disabled', 'correct', 'disabled', 'disabled']);
  });
});
