// A browser can have the app open in several windows, and all of them use the same storage.

const NAME = 'zero1.window';

/**
 * Counts this window. Each one holds the same lock as long as it is open, which ends by itself however it
 * is closed. It has to be counted before it reads anything: whoever deletes something then knows of it.
 * Returns how to find out whether there are others. Where a browser cannot tell, there are none.
 */
export async function joinWindows(): Promise<() => Promise<boolean>> {
  const { locks } = navigator as { locks?: LockManager };
  const isCounted = await new Promise<boolean>((tell) => {
    if (!locks) return tell(false);
    const stay = () => {
      tell(true);
      return new Promise<never>(() => {});
    };
    locks.request(NAME, { mode: 'shared' }, stay).catch(() => tell(false));
  });
  if (!isCounted) return async () => false;
  return async () => ((await locks!.query()).held ?? []).filter(({ name }) => name === NAME).length > 1;
}
