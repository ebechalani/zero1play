// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ignoreSwipes } from './swipes.ts';

let stop: () => void;
beforeEach(() => void (stop = ignoreSwipes(document)));
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

/** A box of 100 pixels with more in it than fits. */
function box(style: string, { wide = 100, high = 100, left = 0, top = 0 } = {}): HTMLElement {
  const element = document.createElement('div');
  element.style.cssText = style;
  for (const [name, value] of Object.entries({ clientWidth: 100, clientHeight: 100, scrollWidth: wide, scrollHeight: high, scrollLeft: left, scrollTop: top })) {
    Object.defineProperty(element, name, { value, configurable: true });
  }
  document.body.append(element);
  return element;
}

/** Moves one finger, or more, and says whether the browser still gets something out of it. */
function swipe(on: Element, dx: number, dy: number, { fingers = 1, cancelable = true } = {}): 'browser' | 'nothing' {
  const send = (type: string, x: number, y: number) => {
    const event = new Event(type, { bubbles: true, cancelable });
    Object.defineProperty(event, 'touches', { value: Array.from({ length: fingers }, (_, i) => ({ clientX: 50 + x + 20 * i, clientY: 50 + y })) });
    on.dispatchEvent(event);
    return event;
  };
  send('touchstart', 0, 0);
  return send('touchmove', dx, dy).defaultPrevented ? 'nothing' : 'browser';
}

describe('a swipe', () => {
  it('does nothing where nothing moves', () => {
    const empty = box('');
    for (const [dx, dy] of [[60, 5], [-60, 5], [5, 60], [40, 39]]) expect(swipe(empty, dx, dy)).toBe('nothing');
    // More than fits, but nobody can push it into view.
    expect(swipe(box('overflow: hidden', { wide: 400 }), -60, 0)).toBe('nothing');
  });

  it('moves a row, but not over its ends', () => {
    const row = (left: number) => box('overflow-x: auto', { wide: 400, left });
    expect([swipe(row(0), 60, 5), swipe(row(0), -60, 5)]).toEqual(['nothing', 'browser']);
    expect([swipe(row(300), 60, 5), swipe(row(300), -60, 5)]).toEqual(['browser', 'nothing']);
    expect(swipe(row(100), 5, 60)).toBe('nothing');
  });

  it('knows that an Arabic row begins on the right', () => {
    const row = (left: number) => box('overflow-x: auto; direction: rtl', { wide: 400, left });
    expect([swipe(row(0), 60, 5), swipe(row(0), -60, 5)]).toEqual(['browser', 'nothing']);
    expect([swipe(row(-300), 60, 5), swipe(row(-300), -60, 5)]).toEqual(['nothing', 'browser']);
  });

  it('may slant, as those of small hands do', () => {
    const page = box('overflow-y: auto', { high: 900, top: 200 });
    expect([swipe(page, 60, -50), swipe(page, -60, 40), swipe(page, 60, -30), swipe(page, 60, 5)]).toEqual(['browser', 'browser', 'nothing', 'nothing']);
    const row = box('overflow-x: auto', { wide: 400, left: 100 });
    expect([swipe(row, 50, -60), swipe(row, -40, 60), swipe(row, 30, -60)]).toEqual(['browser', 'browser', 'nothing']);
    // Over its end a row stays where it is, however the finger moves.
    expect(swipe(box('overflow-x: auto', { wide: 400 }), 50, 45)).toBe('nothing');
  });

  it('finds what moves around the thing under the finger', () => {
    const page = box('overflow-y: auto', { high: 900, top: 200 });
    const row = box('overflow-x: scroll', { wide: 400 });
    const card = document.createElement('button');
    row.append(card);
    page.append(row);
    expect([swipe(card, 5, 60), swipe(card, 5, -60), swipe(card, -60, 5), swipe(card, 60, 5)]).toEqual(['browser', 'browser', 'browser', 'nothing']);
  });

  it('leaves the rest to the browser: two fingers, a page that is enlarged, a slider, and what has begun to move', () => {
    const empty = box('');
    expect(swipe(empty, 60, 0, { fingers: 2 })).toBe('browser');
    expect(swipe(empty, 60, 0, { cancelable: false })).toBe('browser');
    const slider = document.createElement('input');
    empty.append(slider);
    expect(swipe(slider, 60, 0)).toBe('browser');
    vi.stubGlobal('visualViewport', { scale: 2 });
    expect(swipe(empty, 60, 0)).toBe('browser');
  });
});
