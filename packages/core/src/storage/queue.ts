/**
 * Runs work for the same key one piece after the other, in the order it was asked
 * for. Work for different keys runs side by side.
 */
export function createQueue(): <T>(key: string, work: () => Promise<T>) => Promise<T> {
  const last = new Map<string, Promise<void>>();
  return (key, work) => {
    const result = (last.get(key) ?? Promise.resolve()).then(work);
    const done = () => {
      if (last.get(key) === settled) last.delete(key);
    };
    // A failure belongs to whoever asked. The next in line goes ahead.
    const settled: Promise<void> = result.then(done, done);
    last.set(key, settled);
    return result;
  };
}
