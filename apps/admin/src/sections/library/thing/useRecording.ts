import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { createRecorder, RecorderError, useAudio, type Recording as Recorded, type RecorderErrorCode } from '@zero1/audio';
import type { FileRef } from '@zero1/core';
import { useT, type Phrase } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { explain } from '../../../app/errors.ts';
import { useArrival } from './arrivals.ts';
import { S } from './strings.ts';

const EXPLAINED: Partial<Record<RecorderErrorCode, Phrase>> = {
  denied: S.micDenied,
  'no-microphone': S.micMissing,
  busy: S.micBusy,
  unsupported: S.micUnsupported,
  silent: S.micSilent,
};
const MOST_SECONDS = 60;

export interface Recording {
  /** `failed`: it is recorded, but the server could not keep it. */
  state: 'idle' | 'starting' | 'recording' | 'saving' | 'failed';
  problem: Phrase | undefined;
  seconds: number;
  /** An element whose width follows the voice, so that one can see that it is heard. */
  meter: RefObject<HTMLSpanElement | null>;
  start(): Promise<void>;
  /** Ends the recording and keeps it. After a failure it is another attempt. */
  keep(): Promise<void>;
  discard(): void;
}

/** Records with the microphone and keeps the result in the library. */
export function useRecording(name: string, onDone: (file: FileRef) => void): Recording {
  const t = useT();
  const audio = useAudio();
  const toast = useToast();
  const workspace = useWorkspace();
  const [state, setState] = useState<Recording['state']>('idle');
  const [problem, setProblem] = useState<Phrase>();
  const [seconds, setSeconds] = useState(0);
  const meter = useRef<HTMLSpanElement>(null);
  const recorded = useRef<Recorded>(undefined);
  const work = useRef<Promise<void>>(undefined);
  const finish = useRef<() => void>(() => {});
  const recorder = useMemo(() => createRecorder({ maxSeconds: MOST_SECONDS, onEnded: () => finish.current() }), []);
  useEffect(() => () => recorder.cancel(), [recorder]);

  const giveUp = (error: unknown) => {
    setState('idle');
    const text = error instanceof RecorderError ? EXPLAINED[error.code] : explain(error);
    if (text) toast.warning(t(text));
  };
  const start = async () => {
    audio.stopVoice();
    setState('starting');
    try {
      await recorder.start();
      setSeconds(0);
      setState('recording');
    } catch (error) {
      giveUp(error);
    }
  };
  const store = async () => {
    setState('saving');
    try {
      recorded.current ??= await recorder.stop();
    } catch (error) {
      return giveUp(error);
    }
    try {
      const { bytes, durationMs } = recorded.current;
      const { file } = await workspace.upload(bytes, name);
      recorded.current = undefined;
      // At once, because somebody may be waiting to save the thing together with this voice.
      flushSync(() => {
        setState('idle');
        onDone({ ...file, durationMs: Math.round(durationMs) });
      });
    } catch (error) {
      console.warn('A recording could not be saved yet.', error);
      setProblem(explain(error));
      setState('failed');
    }
  };
  // The time can be up in the same moment in which somebody presses the button.
  const keep = () => (work.current ??= store().finally(() => (work.current = undefined)));
  finish.current = () => void keep();
  useArrival(state === 'recording' || state === 'saving' || state === 'failed', keep);

  useEffect(() => {
    if (state !== 'recording') return;
    let frame = 0;
    const draw = () => {
      if (meter.current) meter.current.style.transform = `scaleX(${Math.max(0.04, recorder.level)})`;
      setSeconds(Math.floor(recorder.elapsedMs / 1000));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [state, recorder]);

  return {
    state, problem, seconds, meter, start, keep,
    discard() {
      recorded.current = undefined;
      setState('idle');
    },
  };
}
