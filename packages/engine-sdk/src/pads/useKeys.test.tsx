// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useKeys, type KeysOptions } from './useKeys.ts';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

function listen(options: Partial<KeysOptions> = {}) {
  const onSign = vi.fn();
  const later = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
  renderHook(() => useKeys({ lang: 'en', onSign, ...options }));
  /** Whether the game used the key, as a listener of the app sees it. */
  const press = (key: string, init: KeyboardEventInit = {}, target: Element = document.body) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.addEventListener('keydown', later as unknown as EventListener, { once: true });
    target.dispatchEvent(event);
    return later.mock.results.at(-1)!.value as boolean;
  };
  return { onSign, press };
}

it('takes letters away from the shortcuts of the app, and nothing else', () => {
  const { onSign, press } = listen();
  expect(press('n')).toBe(true);
  expect(onSign).toHaveBeenLastCalledWith('n');
  for (const key of ['Tab', 'Escape', 'ArrowUp', 'PageDown', 'Enter', 'Backspace']) expect(press(key), key).toBe(false);
  for (const init of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) expect(press('s', init)).toBe(false);
  expect(onSign).toHaveBeenCalledTimes(1);
});
it('takes delete and enter only when the game does something with them', () => {
  const [onDelete, onEnter] = [vi.fn(), vi.fn()];
  const { press } = listen({ onDelete, onEnter });
  expect(press('Backspace') && press('Enter')).toBe(true);
  expect([onDelete.mock.calls.length, onEnter.mock.calls.length]).toEqual([1, 1]);
});
it('hears one letter when a key is held down for long', () => {
  const { onSign, press } = listen();
  press('a');
  for (let i = 0; i < 5; i++) expect(press('a', { repeat: true })).toBe(true);
  expect(onSign).toHaveBeenCalledTimes(1);
});
it('hears nothing while the game is paused, behind a dialog, and in a field', () => {
  expect(listen({ paused: true }).press('a')).toBe(false);
  cleanup();
  const { onSign, press } = listen();
  document.body.innerHTML = '<input><dialog open></dialog>';
  expect(press('a')).toBe(false);
  document.querySelector('dialog')!.remove();
  expect(press('a', {}, document.querySelector('input')!)).toBe(false);
  expect(onSign).not.toHaveBeenCalled();
});
it('leaves space and enter to a button that somebody walked to, but not to one that was clicked', () => {
  const onEnter = vi.fn();
  const { onSign, press } = listen({ onEnter });
  document.body.innerHTML = '<button>a</button><button>b</button>';
  const [first, second] = document.querySelectorAll('button');
  first.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  first.focus();
  expect(press('i', {}, first) && press(' ', {}, first) && press('Enter', {}, first)).toBe(true);
  expect(onSign).toHaveBeenLastCalledWith(' ');
  press('Tab', {}, first);
  second.focus();
  expect(press(' ', {}, second)).toBe(false);
  expect(press('Enter', {}, second)).toBe(false);
  expect(press('i', {}, second)).toBe(true);
  expect(onEnter).toHaveBeenCalledTimes(1);
});
