/** Something that happens from time to time, and those who want to know. */
export interface Signal<T = void> {
  /** Returns the function that stops listening. */
  on(listener: (value: T) => void): () => void;
  emit(value: T): void;
}

export function createSignal<T = void>(): Signal<T> {
  const listeners = new Set<(value: T) => void>();
  return {
    on(listener) {
      // Wrapped, so the same function can listen twice and still leave one at a time.
      const entry = (value: T) => listener(value);
      listeners.add(entry);
      return () => void listeners.delete(entry);
    },
    emit(value) {
      for (const listener of listeners) listener(value);
    },
  };
}

/** Resolves after `ms`, or earlier when the signal is aborted or `listen` says that it has happened. */
export function wait(ms: number, signal: AbortSignal, listen?: (happened: () => void) => () => void): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    let stopListening: (() => void) | undefined;
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      stopListening?.();
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener('abort', finish);
    stopListening = listen?.(finish);
  });
}
