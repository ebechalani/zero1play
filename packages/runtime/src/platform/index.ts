import type { Platform, PlatformOptions } from './types.ts';

export * from './types.ts';
export { createSignal, type WritableSignal } from './signal.ts';

/** Picks the adapter for the place the app runs in. Native code is only loaded where it exists. */
export async function detectPlatform(options: PlatformOptions = {}): Promise<Platform> {
  if ('__TAURI_INTERNALS__' in globalThis) return (await import('./desktop.ts')).createDesktopPlatform(options);
  const { Capacitor } = globalThis as { Capacitor?: { isNativePlatform?(): boolean } };
  if (Capacitor?.isNativePlatform?.()) return (await import('./mobile.ts')).createMobilePlatform();
  return (await import('./web.ts')).createWebPlatform(options);
}
