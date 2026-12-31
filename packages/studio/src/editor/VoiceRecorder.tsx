import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '@zero1/art';
import { createRecorder, RecorderError, useAudio, type RecorderErrorCode } from '@zero1/audio';
import type { FileRef } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, IconButton, useToast } from '@zero1/ui';
import { arrivals, type Arrival } from '../arrivals.ts';
import { useStudio } from '../host.tsx';
import { S } from './strings.ts';

const EXPLAINED: Partial<Record<RecorderErrorCode, (typeof S)[keyof typeof S]>> = {
  denied: S.micDenied,
  'no-microphone': S.micMissing,
  busy: S.micBusy,
  unsupported: S.micUnsupported,
  silent: S.micSilent,
};
const MOST_SECONDS = 60;

/** Records a voice with the microphone, right here in the browser. Whoever goes on somewhere else meanwhile keeps what they have said. */
export function VoiceRecorder({ value, onChange }: { value: FileRef | undefined; onChange(file: FileRef | undefined): void }) {
  const { t, n } = useLocale();
  const audio = useAudio();
  const toast = useToast();
  const { storeFile } = useStudio();
  const { url } = useFileUrl(value);
  const [state, setState] = useState<'idle' | 'starting' | 'recording' | 'saving'>('idle');
  const [seconds, setSeconds] = useState(0);
  const meter = useRef<HTMLSpanElement>(null);
  const put = useRef(onChange);
  put.current = onChange;
  /** The recording that goes on. It ends by itself when the time is up. */
  const running = useRef<Arrival>(undefined);
  const recorder = useMemo(() => createRecorder({ maxSeconds: MOST_SECONDS, onEnded: () => void running.current?.finish() }), []);
  const isGone = useRef(false);
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
      if (running.current) void running.current.finish();
      else recorder.cancel();
    };
  }, [recorder]);

  const explain = (error: unknown) => {
    setState('idle');
    if (error instanceof RecorderError) {
      const text = EXPLAINED[error.code];
      if (text) toast.warning(t(text));
      return;
    }
    console.error('A recording could not be saved.', error);
    toast.error(t(S.voiceFailed));
  };
  const start = async () => {
    audio.stopVoice();
    audio.music(null);
    setState('starting');
    // Whoever records the next line has finished the one before.
    await arrivals.finish();
    if (isGone.current) return;
    try {
      await recorder.start();
      announce();
      setSeconds(0);
      setState('recording');
    } catch (error) {
      explain(error);
    }
  };
  const announce = () => {
    let work: Promise<void> | undefined;
    const over = () => {
      running.current = undefined;
      arrived();
    };
    const recording: Arrival = {
      // The time can be up in the same moment in which somebody presses the button.
      finish: () => (work ??= store().finally(over)),
      drop() {
        if (work) return;
        recorder.cancel();
        setState('idle');
        over();
      },
    };
    const arrived = arrivals.add(recording);
    running.current = recording;
  };
  const store = async () => {
    setState('saving');
    try {
      const { bytes, mime, durationMs } = await recorder.stop();
      const file = await storeFile(bytes, mime, { durationMs });
      // At once, because somebody may be waiting to save the game together with this voice.
      flushSync(() => {
        setState('idle');
        put.current(file);
      });
    } catch (error) {
      explain(error);
    }
  };

  // The meter follows the voice, so that one can see that it is heard.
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

  if (state === 'recording') {
    return (
      <div className="ed-voice" data-live>
        <p role="status">{t(S.recording)}</p>
        <span className="ed-voice-meter" aria-hidden>
          <span ref={meter} />
        </span>
        <span className="ed-voice-time" dir="ltr">
          {n(Math.floor(seconds / 60))}:{n(Math.floor((seconds % 60) / 10))}
          {n(seconds % 10)}
        </span>
        <Button variant="danger" icon="stop" onClick={() => void running.current?.finish()}>
          {t(S.stop)}
        </Button>
      </div>
    );
  }
  return (
    <div className="ed-voice">
      {value ? (
        <>
          <Button icon="play" disabled={!url} onClick={() => url && void audio.playUrl(url)}>
            {t(S.listen)}
          </Button>
          <IconButton icon="record" variant="secondary" loading={state !== 'idle'} label={t(S.recordAgain)} onClick={() => void start()} />
          <IconButton icon="trash" label={t(S.deleteRecording)} onClick={() => onChange(undefined)} />
        </>
      ) : (
        <Button icon="microphone" loading={state !== 'idle'} onClick={() => void start()}>
          {t(S.record)}
        </Button>
      )}
      <p>
        <Icon name="voice" />
        {t(S.voiceText)}
      </p>
    </div>
  );
}
