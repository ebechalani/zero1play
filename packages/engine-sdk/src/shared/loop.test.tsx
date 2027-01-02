// @vitest-environment happy-dom
import { startTransition, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { STEP, useGameLoop } from './loop.ts';

/** What waits for the next picture of the screen. */
let waiting: Map<number, (now: number) => void>;
let now = 0;
const picture = (after: number) => {
  now += after;
  const all = [...waiting.values()];
  waiting.clear();
  for (const show of all) show(now);
};
beforeEach(() => {
  waiting = new Map();
  now = performance.now();
  let last = 0;
  vi.stubGlobal('requestAnimationFrame', (show: (now: number) => void) => (waiting.set(++last, show), last));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => waiting.delete(id));
});
afterEach(() => vi.unstubAllGlobals());

const step = vi.fn();
function Game({ runs = true }: { runs?: boolean }) {
  const ball = useRef<HTMLSpanElement>(null);
  useGameLoop({ runs, step, draw: () => void (ball.current!.style.top = `${step.mock.calls.length}px`) });
  return <span ref={ball} />;
}

it('takes as many steps as time has gone by, and none during a pause', () => {
  const root = createRoot(document.createElement('div'));
  step.mockClear();
  flushSync(() => root.render(<Game />));
  picture(0);
  step.mockClear();
  picture(STEP * 5000 + 0.1);
  expect(step).toHaveBeenCalledTimes(5);
  flushSync(() => root.render(<Game runs={false} />));
  expect(waiting.size).toBe(0);
  root.unmount();
});

it('stops in the same moment as the game goes, also when another screen comes in its own time', async () => {
  const box = document.createElement('div');
  const root = createRoot(box);
  flushSync(() => root.render(<Game />));
  expect(waiting.size).toBe(1);
  const gone = new Promise<number>((resolve) => new MutationObserver(() => resolve(waiting.size)).observe(box, { childList: true }));
  startTransition(() => root.render(null));
  expect(await gone).toBe(0);
  expect(() => picture(16)).not.toThrow();
});
