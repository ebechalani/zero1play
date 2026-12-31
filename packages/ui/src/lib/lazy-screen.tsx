import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';

export interface NotLoadedProps {
  onRetry(): void;
  isTrying: boolean;
}

/** Without a connection the browser would show its own error page, and the whole app would be gone. */
const isReachable = () => fetch(location.href, { cache: 'no-store' }).then(({ ok }) => ok, () => false);

/**
 * The code of a screen, for the `lazy` of a route. The router shows nothing at all when it cannot be loaded:
 * without a connection, or when an update has replaced the files. So `NotLoaded` says it, and the screen is
 * asked for again when it is opened once more, when the connection is back, and when somebody presses the button.
 */
export async function loadScreen(load: () => Promise<{ Screen: ComponentType }>, NotLoaded: ComponentType<NotLoadedProps>): Promise<ComponentType> {
  let loaded: ComponentType | undefined;
  const isLoaded = () =>
    load().then(
      ({ Screen }) => {
        loaded = Screen;
        return true;
      },
      (error) => {
        console.error('A screen could not be loaded.', error);
        return false;
      },
    );
  if (await isLoaded()) return loaded!;

  let isJustTried = true;
  return function LateScreen() {
    const [Screen, setScreen] = useState(() => loaded);
    const [isTrying, setIsTrying] = useState(false);
    const isBusy = useRef(false);
    const retry = useCallback(async (isAsked: boolean) => {
      if (isBusy.current) return;
      isBusy.current = true;
      setIsTrying(true);
      if (await isLoaded()) setScreen(() => loaded);
      // The files have new names after an update. The page itself knows them.
      else if (isAsked && (await isReachable())) location.reload();
      isBusy.current = false;
      setIsTrying(false);
    }, []);
    useEffect(() => {
      if (Screen) return;
      const tryAgain = () => void retry(false);
      if (!isJustTried) tryAgain();
      isJustTried = false;
      window.addEventListener('online', tryAgain);
      return () => window.removeEventListener('online', tryAgain);
    }, [Screen, retry]);
    return Screen ? <Screen /> : <NotLoaded onRetry={() => void retry(true)} isTrying={isTrying} />;
  };
}
