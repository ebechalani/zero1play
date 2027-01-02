// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useStageSize } from './useStageSize.ts';

let room = { width: 0, height: 0 };
let turn = () => {};

function Game() {
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  return <div ref={stage}>{`${width} x ${height}`}</div>;
}
const inRoomOf = (width: number, height: number) => {
  room = { width, height };
  act(() => turn());
};

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    constructor(tell: () => void) { turn = tell; }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => room.width);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => room.height);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('tells the new size of a room', () => {
  room = { width: 360, height: 640 };
  const { container } = render(<Game />);
  expect(container.textContent).toBe('360 x 640');
  inRoomOf(640, 360);
  expect(container.textContent).toBe('640 x 360');
});

it('keeps the size while a room that is being turned has no height', () => {
  room = { width: 360, height: 640 };
  const { container } = render(<Game />);
  inRoomOf(640, 0);
  expect(container.textContent).toBe('360 x 640');
  inRoomOf(640, 360);
  expect(container.textContent).toBe('640 x 360');
});

it('knows a width also where there is no height yet', () => {
  room = { width: 360, height: 0 };
  const { container } = render(<Game />);
  expect(container.textContent).toBe('360 x 0');
  inRoomOf(360, 200);
  expect(container.textContent).toBe('360 x 200');
});
