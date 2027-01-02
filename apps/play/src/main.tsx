import '@zero1/ui/styles.css';
import './app/app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { TrustedKeys } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { createApp, detectPlatform } from '@zero1/runtime';
import { setUpKeyboard } from '@zero1/ui';
import { App } from './app/App.tsx';
import { BootFailed } from './app/failures.tsx';
import { findPace, watchCircle } from './app/pace.ts';
import { createRouter } from './app/routes.tsx';

setUpKeyboard();
watchCircle();
const root = createRoot(document.getElementById('root')!);
// The first screen is on its way while the app gets ready.
const router = createRouter();

function readKeys(text: string | undefined): TrustedKeys {
  if (!text) return {};
  try {
    return JSON.parse(text) as TrustedKeys;
  } catch {
    console.error('VITE_CONTENT_KEYS is not valid JSON. New content cannot be verified and will not be installed.');
    return {};
  }
}

try {
  const app = await createApp({
    platform: await detectPlatform({
      serviceWorker: import.meta.env.PROD && !import.meta.env.VITE_PACKAGED ? './sw.js' : undefined,
      appUpdates: import.meta.env.VITE_APP_UPDATES,
    }),
    appVersion: __APP_VERSION__,
    engines: ENGINES,
    contentUrl: import.meta.env.VITE_CONTENT_URL ?? '',
    trustedKeys: readKeys(import.meta.env.VITE_CONTENT_KEYS),
    // The admin portal opens the app with a secret channel to try out drafts.
    preview: new URLSearchParams(location.search).get('preview'),
  });
  root.render(
    <StrictMode>
      <App app={app} router={router} />
    </StrictMode>,
  );
  // The first screen is there. Now an update that was just installed counts as good.
  requestAnimationFrame(() => setTimeout(() => void app.started(), 1500));
  setTimeout(() => void findPace(), 5000);
} catch (error) {
  console.error('The app could not start.', error);
  root.render(<BootFailed error={error} />);
}
