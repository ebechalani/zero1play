import { useCallback, useEffect, useRef, useState } from 'react';

interface Answer<T> {
  /** Stays while a newer one is on its way. */
  value: T | undefined;
  error: unknown;
  isLoading: boolean;
  ask(): void;
}

/** Asks the server when the page opens, and again when `question` changes. Only the last answer counts. */
export function useAnswer<T>(question: () => Promise<T>): Answer<T> {
  const [state, setState] = useState<Omit<Answer<T>, 'ask'>>({ value: undefined, error: null, isLoading: true });
  const latest = useRef(0);
  const ask = useCallback(() => {
    const turn = ++latest.current;
    setState((before) => ({ ...before, isLoading: true }));
    question().then(
      (value) => turn === latest.current && setState({ value, error: null, isLoading: false }),
      (error: unknown) => {
        console.error(error);
        if (turn === latest.current) setState((before) => ({ ...before, error, isLoading: false }));
      },
    );
  }, [question]);
  useEffect(() => {
    ask();
    return () => {
      latest.current++;
    };
  }, [ask]);
  return { ...state, ask };
}
