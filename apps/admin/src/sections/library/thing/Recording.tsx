import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button } from '@zero1/ui';
import { S as L } from '../strings.ts';
import { S } from './strings.ts';
import type { Recording } from './useRecording.ts';

/** For how long the microphone has been open. */
export function RecordingTime({ recording: { seconds } }: { recording: Recording }) {
  const { n } = useLocale();
  return (
    <span className="library-recording-time" dir="ltr">
      {n(Math.floor(seconds / 60))}:{n(Math.floor((seconds % 60) / 10))}
      {n(seconds % 10)}
    </span>
  );
}

/** Shows that the microphone hears something. */
export function RecordingMeter({ recording: { meter } }: { recording: Recording }) {
  const { t } = useLocale();
  return (
    <span className="library-recording-meter">
      <span className="sr-only" role="status">
        {t(S.recording)}
      </span>
      <span ref={meter} aria-hidden />
    </span>
  );
}

/** Nobody has to speak twice because the line was down for a moment. */
export function RecordingFailed({ recording: { problem, keep, discard } }: { recording: Recording }) {
  const { t } = useLocale();
  return (
    <div className="library-recording-failed">
      <p className="library-hint" role="alert" data-warning>
        <Icon name="warning" />
        <span>
          {t(problem)} {t(S.stillHere)}
        </span>
      </p>
      <Button size="sm" icon="refresh" onClick={() => void keep()}>
        {t(L.tryAgain)}
      </Button>
      <Button size="sm" variant="quiet" icon="trash" onClick={discard}>
        {t(S.discard)}
      </Button>
    </div>
  );
}
