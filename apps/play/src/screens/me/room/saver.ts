/**
 * Saves one version at a time. What changes meanwhile waits, and only its newest version is saved.
 * Quick hands never have to wait for a slow disk.
 */
export function createSaver<T>(write: (value: T) => Promise<unknown>, onFailed: (error: unknown) => void): (value: T) => void {
  let waiting: { value: T } | null = null;
  let isBusy = false;
  const run = async () => {
    isBusy = true;
    while (waiting) {
      const { value }: { value: T } = waiting;
      waiting = null;
      try {
        await write(value);
      } catch (error) {
        // A newer version that is still waiting may do better.
        if (!waiting) onFailed(error);
      }
    }
    isBusy = false;
  };
  return (value) => {
    waiting = { value };
    if (!isBusy) void run();
  };
}
