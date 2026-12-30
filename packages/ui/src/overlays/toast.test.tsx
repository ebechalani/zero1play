// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog, UiProvider, useToast, type Toaster } from '../index.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup(children?: React.ReactNode): Toaster {
  let toaster!: Toaster;
  const Grab = () => {
    toaster = useToast();
    return null;
  };
  render(
    <UiProvider>
      <Grab />
      {children}
    </UiProvider>,
  );
  return toaster;
}
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('useToast', () => {
  it('shows a message for a while', async () => {
    const toast = setup();
    act(() => void toast.success('Saved'));
    expect(screen.getByRole('region', { name: 'Notifications' }).textContent).toContain('Saved');
    await wait(3000);
    expect(screen.queryByText('Saved')).toBeTruthy();
    await wait(1500);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('stays longer when there is more to read', async () => {
    const toast = setup();
    const long = 'This device does not allow the microphone. Allow it in the settings of the browser or the device.';
    act(() => void toast.warning(long));
    await wait(7000);
    expect(screen.queryByText(long)).toBeTruthy();
    await wait(2000);
    expect(screen.queryByText(long)).toBeNull();
  });

  it('waits while somebody is reading it', async () => {
    const toast = setup();
    act(() => void toast.info('Read me'));
    fireEvent.pointerEnter(screen.getByRole('region'));
    await wait(60_000);
    expect(screen.queryByText('Read me')).toBeTruthy();
    fireEvent.pointerLeave(screen.getByRole('region'));
    await wait(5000);
    expect(screen.queryByText('Read me')).toBeNull();
  });

  it('runs its action once and disappears', async () => {
    const toast = setup();
    const onAction = vi.fn();
    act(() => void toast.success('Deleted', { action: { label: 'Undo', onAction } }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await wait(0);
    expect(onAction).toHaveBeenCalledOnce();
    expect(screen.queryByText('Deleted')).toBeNull();
  });

  it('announces errors at once, keeps four messages at most and can be dismissed', async () => {
    const toast = setup();
    act(() => {
      for (const n of [1, 2, 3, 4]) toast.info(`Message ${n}`);
      toast.error('Broken', { duration: null });
    });
    expect(screen.queryByText('Message 1')).toBeNull();
    expect(screen.queryByText('Message 2')).toBeTruthy();
    const alert = screen.getByRole('alert');
    await wait(60_000);
    expect(alert.isConnected).toBe(true);
    fireEvent.click(alert.querySelector('[aria-label="Close"]')!);
    await wait(0);
    expect(alert.isConnected).toBe(false);
  });

  it('moves into an open dialog, because everything outside it is inert', () => {
    const toast = setup(<Dialog open title="Pictures" onClose={() => {}} />);
    act(() => void toast.success('Saved'));
    expect(screen.getByRole('dialog').contains(screen.getByText('Saved'))).toBe(true);
  });
});
