import { AdminError, type AdminBackend } from '@zero1/core';

/** Where the app is. Null when the portal was built without its address. */
export function playUrl({ kind }: Pick<AdminBackend, 'kind'>): string | null {
  return import.meta.env.VITE_PLAY_URL || (kind === 'demo' ? 'http://localhost:5173' : null);
}

/** The app with a preview that only people with this address can see. */
export function previewUrl(address: string, channel: string): string {
  const url = new URL(address);
  url.searchParams.set('preview', channel);
  return url.href;
}

/**
 * Opens a tab for an address that is only known in a moment. Browsers allow a new tab
 * during the click and not later, so it opens at once and says what it is waiting for.
 */
export async function openLater(waitingText: string, find: () => Promise<string>): Promise<void> {
  const tab = window.open('', '_blank');
  if (tab) {
    tab.opener = null;
    tab.document.title = waitingText;
    tab.document.body.textContent = waitingText;
    tab.document.body.style.cssText = 'display:grid;place-items:center;min-height:90vh;margin:0;background:#fffcf5;color:#1e2a5a;font:600 1.25rem system-ui,sans-serif';
  }
  try {
    const address = await find();
    if (tab && !tab.closed) tab.location.replace(address);
  } catch (error) {
    tab?.close();
    throw error instanceof AdminError ? error : new AdminError('server', String(error));
  }
}
