// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadScreen, type NotLoadedProps } from './lazy-screen.tsx';

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const NotLoaded = ({ onRetry, isTrying }: NotLoadedProps) => (
  <button type="button" disabled={isTrying} onClick={onRetry}>
    Try again
  </button>
);
const later = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

/** An app with a screen whose files cannot be loaded, and a server that answers or not. */
async function open({ isThere }: { isThere: boolean }) {
  const load = vi.fn(async (): Promise<{ Screen: () => React.ReactNode }> => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => (isThere ? new Response('') : Promise.reject(new TypeError('Failed to fetch'))));
  const reload = vi.spyOn(location, 'reload').mockImplementation(() => {});
  const router = createMemoryRouter(
    [
      {
        element: <Outlet />,
        hydrateFallbackElement: <p>Wait</p>,
        children: [
          { path: '/', element: <p>Home</p> },
          { path: '/far', lazy: async () => ({ Component: await loadScreen(load, NotLoaded) }) },
        ],
      },
    ],
    { initialEntries: ['/far'] },
  );
  render(<RouterProvider router={router} />);
  await later();
  return { load, reload, go: (to: string) => act(() => router.navigate(to)), arrive: () => load.mockImplementation(async () => ({ Screen: () => <p>Far away</p> })) };
}
const press = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await later();
};

it('says that a screen could not be loaded, and shows it as soon as the connection is back', async () => {
  const { reload, arrive } = await open({ isThere: false });
  await press();
  // Nothing to go on with yet, and nothing is lost.
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Try again' }).disabled).toBe(false);
  arrive();
  fireEvent(window, new Event('online'));
  await screen.findByText('Far away');
  expect(reload).not.toHaveBeenCalled();
});

it('tries again when somebody comes back, and then keeps the screen', async () => {
  const { load, go, arrive } = await open({ isThere: false });
  await go('/');
  arrive();
  await go('/far');
  await screen.findByText('Far away');
  const times = load.mock.calls.length;
  await go('/');
  await go('/far');
  expect(screen.getByText('Far away')).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(times);
});

it('starts the app again after an update has replaced the files, but only when somebody asks for it', async () => {
  const { reload } = await open({ isThere: true });
  fireEvent(window, new Event('online'));
  await later();
  expect(reload).not.toHaveBeenCalled();
  await press();
  expect(reload).toHaveBeenCalledOnce();
});
