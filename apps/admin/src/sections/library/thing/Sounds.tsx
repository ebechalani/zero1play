import type { FileRef, Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, IconButton, Panel } from '@zero1/ui';
import { ListenButton } from '../ListenButton.tsx';
import { RecordingFailed, RecordingMeter, RecordingTime } from './Recording.tsx';
import { S } from './strings.ts';
import { useFilePlace } from './useFilePlace.tsx';
import type { Change } from './usePicture.ts';
import { useRecording } from './useRecording.ts';

const MOST = 8;

/** The noises of a thing, or what a sound is made of. */
export function Sounds({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t, n } = useLocale();
  const { sounds, kind } = data;
  const add = (file: FileRef) => onChange((now) => ({ ...now, sounds: [...now.sounds.filter(({ hash }) => hash !== file.hash), file].slice(-MOST) }));
  const recording = useRecording(t(data.name) || 'sound', add);
  const isOn = recording.state === 'recording';
  const place = useFilePlace('audio', t(S.uploadSound), add);
  return (
    <Panel title={t(kind === 'sound' ? S.sound : S.sounds)} description={kind === 'sound' ? undefined : t(S.soundsText)}>
      <div className="library-sounds" data-gap={kind === 'sound' ? 'file' : undefined} {...place.drop}>
        {sounds.length > 0 && (
          <ul>
            {sounds.map((file, i) => (
              <li key={file.hash}>
                <ListenButton file={file} name={t(S.soundNumber, { number: n(i + 1) })} />
                <span>
                  <strong>
                    <bdi>{file.name ?? t(S.soundNumber, { number: n(i + 1) })}</bdi>
                  </strong>
                  {file.durationMs !== undefined && <small>{t(S.seconds, { seconds: n(Math.max(0.1, Math.round(file.durationMs / 100) / 10)) })}</small>}
                </span>
                <IconButton icon="trash" label={t(S.removeSound, { number: n(i + 1) })} onClick={() => onChange({ sounds: sounds.filter((other) => other !== file) })} />
              </li>
            ))}
          </ul>
        )}
        {recording.state === 'failed' ? (
          <RecordingFailed recording={recording} />
        ) : (
          sounds.length < MOST && (
            <div className="page-actions">
              <Button
                icon={isOn ? 'stop' : 'microphone'}
                variant={isOn ? 'danger' : 'secondary'}
                loading={recording.state === 'starting' || recording.state === 'saving'}
                onClick={() => void (isOn ? recording.keep() : recording.start())}
              >
                {t(isOn ? S.stop : S.record)}
              </Button>
              {isOn ? (
                <>
                  <RecordingTime recording={recording} />
                  <RecordingMeter recording={recording} />
                </>
              ) : (
                <Button icon="upload" loading={place.isBusy} onClick={place.choose}>
                  {t(S.uploadSound)}
                </Button>
              )}
              {place.input}
            </div>
          )
        )}
      </div>
    </Panel>
  );
}
