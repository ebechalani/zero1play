// @vitest-environment happy-dom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { setUpKeyboard } from './keyboard.ts';

const asked = vi.fn();
beforeAll(() => {
  for (const { prototype } of [HTMLElement, SVGElement]) prototype.focus = asked;
  setUpKeyboard();
});

it('shows the ring after a key, and not after a finger or the mouse', () => {
  document.body.innerHTML = '<button></button><input type="radio"><input><textarea></textarea><svg><g tabindex="0"></g></svg>';
  const how = (selector: string, options?: FocusOptions) => {
    document.querySelector<HTMLElement>(selector)!.focus(options);
    return asked.mock.lastCall![0];
  };

  expect(how('button')).toEqual({ focusVisible: false });
  dispatchEvent(new Event('keydown'));
  expect(how('button', { preventScroll: true })).toEqual({ focusVisible: true, preventScroll: true });
  expect(how('g')).toEqual({ focusVisible: true });
  dispatchEvent(new Event('pointerdown'));
  expect(how('input[type="radio"]')).toEqual({ focusVisible: false });
  expect(how('g')).toEqual({ focusVisible: false });
  expect(how('button', { focusVisible: true })).toEqual({ focusVisible: true });
  // Whoever writes sees where, whatever was used before.
  expect([how('input:not([type])'), how('textarea', { preventScroll: true })]).toEqual([undefined, { preventScroll: true }]);
});

describe('the arrow keys in a page from right to left', () => {
  const press = (element: Element, key: string, more: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('move the knob of a slider to where they point', () => {
    document.body.innerHTML = '<div dir="rtl"><input type="range" min="0" max="10" step="5" value="5"></div>';
    const slider = document.querySelector('input')!;
    // happy-dom does not know the steps of a slider.
    const step = (by: number) => () => void (slider.value = String(Math.min(10, Math.max(0, Number(slider.value) + by))));
    Object.assign(slider, { stepUp: step(5), stepDown: step(-5) });
    const heard: string[] = [];
    for (const type of ['input', 'change']) document.body.addEventListener(type, () => heard.push(`${type} ${slider.value}`));
    expect(press(slider, 'ArrowLeft')).toBe(true);
    // At the end, nothing changes any more.
    press(slider, 'ArrowLeft');
    press(slider, 'ArrowRight');
    expect(heard).toEqual(['input 10', 'change 10', 'input 5', 'change 5']);
    // The browser does the rest.
    expect([press(slider, 'ArrowUp'), press(slider, 'Home'), press(slider, 'ArrowLeft', { ctrlKey: true })]).toEqual([false, false, false]);
  });

  it('go to the choice that lies there, and round at the ends', () => {
    const choice = (name: string, more = '') => `<input type="radio" name="${name}" ${more}>`;
    document.body.innerHTML = `<div dir="rtl">${choice('a', 'id="first" checked')}${choice('b')}${choice('a', 'disabled')}${choice('a', 'id="last"')}</div>`;
    const chosen = () => [...document.querySelectorAll<HTMLInputElement>('[name=a]')].find(({ checked }) => checked)!.id;
    press(document.querySelector('#first')!, 'ArrowLeft');
    expect([chosen(), asked.mock.contexts.at(-1)]).toEqual(['last', document.querySelector('#last')]);
    press(document.querySelector('#last')!, 'ArrowLeft');
    expect(chosen()).toBe('first');
    press(document.querySelector('#first')!, 'ArrowRight');
    expect(chosen()).toBe('last');
  });

  it('are left to the browser in English, and to a part of the page that uses them itself', () => {
    document.body.innerHTML = '<input type="range" id="english"><div dir="rtl"><input type="range" id="taken"><button></button></div>';
    document.querySelector('#taken')!.addEventListener('keydown', (event) => event.preventDefault());
    const before = document.querySelector<HTMLInputElement>('#taken')!.value;
    expect([press(document.querySelector('#english')!, 'ArrowLeft'), press(document.querySelector('button')!, 'ArrowLeft')]).toEqual([false, false]);
    press(document.querySelector('#taken')!, 'ArrowLeft');
    expect(document.querySelector<HTMLInputElement>('#taken')!.value).toBe(before);
  });
});
