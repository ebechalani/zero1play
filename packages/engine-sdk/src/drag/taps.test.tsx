// @vitest-environment happy-dom
// Taps as small hands make them: twice in a row, and with a finger that slips a little.
import { act, cleanup, render } from '@testing-library/react';
import { LocaleProvider } from '@zero1/i18n';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { StageApi, StageEnv } from '../types.ts';
import { DragArea } from './DragArea.tsx';
import { DragPiece } from './DragPiece.tsx';
import { DropTarget } from './DropTarget.tsx';

beforeEach(() => {
  // The pretend browser knows neither of them.
  Element.prototype.getAnimations ??= () => [];
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(cleanup);

const calm = { paused: false, reveal: false, tapMode: false, reducedMotion: true, speed: 1 } as StageEnv;
const api = { sfx() {}, announce() {} } as unknown as StageApi;
const cow = () => document.querySelector<HTMLElement>('[data-piece="cow"]')!;
const isInHand = () => cow().dataset.view === 'held';
const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));

const finger = (on: Element, type: string, x: number, buttons = 1) =>
  act(() => void on.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, buttons, clientX: x, clientY: 300 })));
const click = (on: Element, x: number) => act(() => void on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: 300 })));

/** A tap as a tablet reports it. `slip`: so many pixels the finger moves in between. */
function tap(slip = 0) {
  const on = cow();
  finger(on, 'pointerdown', 300);
  if (slip > 0) finger(on, 'pointermove', 300 + slip);
  finger(on, 'pointerup', 300 + slip, 0);
  click(on, 300 + slip);
}

/** A cow in a tray, and a farm where it can go. */
function Farm({ everyTap, onTap, paused = false }: { everyTap?: boolean; onTap?(): void; paused?: boolean }) {
  const [place, setPlace] = useState('tray');
  const placeFor = () => {
    onTap!();
    return null;
  };
  const piece = (
    <DragPiece id="cow" label="Cow" everyTap={everyTap}>
      <b>cow</b>
    </DragPiece>
  );
  return (
    <LocaleProvider lang="en">
      <DragArea env={{ ...calm, paused }} api={api} onDrop={({ targetId }) => setPlace(targetId)} placeFor={onTap && placeFor}>
        {['tray', 'farm'].map((id) => (
          <DropTarget key={id} id={id} label={id} accepts={place !== id}>
            {place === id && piece}
          </DropTarget>
        ))}
      </DragArea>
    </LocaleProvider>
  );
}

it.each([
  [0, 0],
  [0, 10],
  [10, 0],
  [10, 10],
])('keeps a piece in hand after a double tap that slips by %i and %i pixels', async (first, second) => {
  render(<Farm />);
  tap(first);
  expect(isInHand()).toBe(true);
  await wait(150);
  tap(second);
  expect(isInHand()).toBe(true);
  // A tap after a while is a wish of its own.
  await wait(400);
  tap(second);
  expect(isInHand()).toBe(false);
});

it('counts a double tap once, and every tap where every tap does something', () => {
  let taps = 0;
  const { unmount } = render(<Farm onTap={() => (taps += 1)} />);
  for (let i = 0; i < 2; i++) tap();
  expect(taps).toBe(1);
  unmount();
  render(<Farm everyTap onTap={() => (taps += 1)} />);
  for (let i = 0; i < 3; i++) tap();
  expect(taps).toBe(4);
});

it('counts the tap after one that came too early', () => {
  const { rerender } = render(<Farm paused />);
  tap();
  expect(isInHand()).toBe(false);
  rerender(<Farm />);
  tap();
  expect(isInHand()).toBe(true);
});

it.each([0, 200])('takes letting go for no wish when a menu has come and gone under the finger, which had moved by %i pixels', async (way) => {
  let taps = 0;
  const show = (paused: boolean) => <Farm paused={paused} onTap={() => (taps += 1)} />;
  const { rerender } = render(show(false));
  finger(cow(), 'pointerdown', 300);
  if (way > 0) finger(cow(), 'pointermove', 300 + way);
  rerender(show(true));
  rerender(show(false));
  await wait(200);
  finger(cow(), 'pointerup', 300 + way, 0);
  click(cow(), 300 + way);
  expect([taps, isInHand()]).toEqual([0, false]);
  // The next tap is a wish again.
  await wait(400);
  tap();
  expect(taps).toBe(1);
});

it('never takes a key for the echo of a finger', () => {
  let taps = 0;
  render(<Farm onTap={() => (taps += 1)} />);
  tap(10);
  // What a screen reader sends for its own keys.
  act(() => cow().click());
  expect(taps).toBe(2);
});
