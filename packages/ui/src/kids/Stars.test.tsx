// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Stars } from '../index.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const inView = (box: HTMLElement) => box.querySelectorAll('.z1-star-full').length;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('Stars', () => {
  it('shows what was earned right away, and says it', () => {
    const { container } = render(<Stars value={2} />);
    expect(inView(container)).toBe(2);
    expect(screen.getByRole('img', { name: /2.*3/ })).toBeTruthy();
  });

  it('lets the stars land one after the other, and tells when each one does', () => {
    const onLand = vi.fn();
    const { container } = render(<Stars value={2} reveal onLand={onLand} />);
    expect(inView(container)).toBe(0);
    wait(300);
    expect(inView(container)).toBe(1);
    expect(onLand).not.toHaveBeenCalled();
    wait(300);
    expect(onLand.mock.calls).toEqual([[1]]);
    wait(2000);
    expect(inView(container)).toBe(2);
    expect(onLand.mock.calls).toEqual([[1], [2]]);
  });
});
