import { useCallback, useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { changeThings } from '../library/save.ts';
import { withAnswer } from './facts.ts';

type Answers = ReadonlyMap<string, string | null>;
/** Several quick touches become one trip to the server. */
const PAUSE = 500;

interface GivenAnswers {
  /** What was touched and is not on the server yet, by the id of the thing. */
  waiting: Answers;
  give(id: string, answer: string | null): void;
  /** Null as long as nothing was touched. */
  state: 'saved' | 'saving' | 'failed' | null;
  retry(): void;
}

/** Answers are shown at once and saved behind the scenes, a few at a time. */
export function useAnswers(factId: string): GivenAnswers {
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const [waiting, setWaiting] = useState<Answers>(new Map());
  const [state, setState] = useState<GivenAnswers['state']>(null);
  const queue = useRef(new Map<string, string | null>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isRunning = useRef(false);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (isRunning.current || queue.current.size === 0) return;
    isRunning.current = true;
    const part = queue.current;
    queue.current = new Map();
    const saved = await attempt(() => changeThings(workspace, [...part.keys()], (thing) => ({ ...thing, data: withAnswer(thing.data, factId, part.get(thing.id)!) })));
    isRunning.current = false;
    if (!saved) {
      // Nothing is lost: what was touched since then counts more.
      queue.current = new Map([...part, ...queue.current]);
      setState('failed');
      return;
    }
    setWaiting((now) => new Map([...now].filter(([id]) => !part.has(id) || queue.current.has(id))));
    if (queue.current.size > 0) void save();
    else setState('saved');
  }, [workspace, attempt, factId]);

  const give = (id: string, answer: string | null) => {
    queue.current.set(id, answer);
    setWaiting((now) => new Map(now).set(id, answer));
    setState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), PAUSE);
  };
  const retry = () => {
    setState('saving');
    void save();
  };

  // Whoever goes on to another page takes nothing with him that is not saved.
  useEffect(() => () => void save(), [save]);
  useEffect(() => {
    if (state === null || state === 'saved') return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [state]);
  return { waiting, give, state, retry };
}
