import { useAudio, useCanSpeak } from '@zero1/audio';
import { LANG_INFO, LANGS, PICTURE_KINDS, type FileRef, type Lang, type LocalizedText, type Resource, type ResourceKind } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { IconButton, LocalizedField, Menu, Panel, TextField } from '@zero1/ui';
import { S as K } from '../../../parts/strings.ts';
import { RecordingFailed, RecordingMeter, RecordingTime } from './Recording.tsx';
import { S } from './strings.ts';
import { useFilePlace } from './useFilePlace.tsx';
import type { Change } from './usePicture.ts';
import { useRecording } from './useRecording.ts';

/** Nobody counts several farms at night. */
const WITHOUT_PLURAL: readonly ResourceKind[] = ['character', 'background', 'letter', 'sound', 'video'];

/** Leaves no empty texts behind, so that a missing name is really missing. */
function withText(texts: LocalizedText | undefined, lang: Lang, text: string): LocalizedText {
  const next = { ...texts };
  if (text) next[lang] = text;
  else delete next[lang];
  return next;
}

/** What it is called, how that sounds, and what somebody hears who cannot see it. */
export function Names({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t } = useLocale();
  const hasPlural = !WITHOUT_PLURAL.includes(data.kind) || Object.keys(data.plural ?? {}).length > 0;
  const hasVoice = PICTURE_KINDS.includes(data.kind);
  const setVoice = (lang: Lang) => (file: FileRef | undefined) =>
    onChange((now) => {
      const audio = { ...now.audio };
      if (file) audio[lang] = file;
      else delete audio[lang];
      return { ...now, audio };
    });
  return (
    <Panel title={t(hasVoice ? S.names : S.justNames)}>
      <div className="library-words" data-plural={hasPlural || undefined} data-voice={hasVoice || undefined}>
        <p aria-hidden>
          <span />
          <span>{t(hasPlural ? S.one : K.name)}</span>
          {hasPlural && <span>{t(S.several)}</span>}
          {hasVoice && <span>{t(S.voice)}</span>}
        </p>
        {LANGS.map((lang) => {
          const { nativeName: language, dir } = LANG_INFO[lang];
          const name = data.name[lang] ?? '';
          return (
            <div key={lang}>
              <strong lang={lang}>{language}</strong>
              <TextField label={t(S.oneIn, { language })} hideLabel lang={lang} dir={dir} maxLength={200} data-gap={`name-${lang}`} value={name} onChange={(text) => onChange({ name: withText(data.name, lang, text) })} />
              {hasPlural && (
                <TextField label={t(S.severalIn, { language })} hideLabel lang={lang} dir={dir} maxLength={200} placeholder={t(S.several)} value={data.plural?.[lang] ?? ''} onChange={(text) => onChange({ plural: withText(data.plural, lang, text) })} />
              )}
              {hasVoice && <Voice lang={lang} text={name} file={data.audio[lang]} onChange={setVoice(lang)} />}
            </div>
          );
        })}
      </div>
      {data.kind !== 'sound' && <LocalizedField label={t(S.alt)} help={t(S.altHelp)} optional maxLength={200} value={data.alt ?? {}} onChange={(alt) => onChange({ alt: Object.keys(alt).length > 0 ? alt : undefined })} />}
    </Panel>
  );
}

interface VoiceProps {
  lang: Lang;
  /** What the device says while there is no recording. */
  text: string;
  file: FileRef | undefined;
  onChange(file: FileRef | undefined): void;
}

function Voice({ lang, text, file, onChange }: VoiceProps) {
  const { t, n } = useLocale();
  const audio = useAudio();
  const canSpeak = useCanSpeak(lang);
  const { url } = useFileUrl(file);
  const language = LANG_INFO[lang].nativeName;
  const recording = useRecording(`${text || 'voice'}-${lang}`, onChange);
  const place = useFilePlace('audio', `${t(S.uploadSound)}: ${language}`, onChange);
  const isOn = recording.state === 'recording';
  const length = file?.durationMs;
  const heard = length === undefined ? t(S.recordedOnce) : t(S.recorded, { seconds: n(Math.max(1, Math.round(length / 1000))) });
  return (
    <>
      <div className="library-voice" {...place.drop}>
        {isOn ? (
          <RecordingTime recording={recording} />
        ) : (
          <IconButton
            icon={file ? 'play' : 'sound'}
            variant={file ? 'primary' : 'secondary'}
            label={t(file ? S.hearVoice : S.hearDevice, { language })}
            disabled={file ? !url : !canSpeak || !text}
            onClick={() => void (file ? audio.playUrl(url!) : audio.say(text, lang))}
          />
        )}
        <IconButton
          icon={isOn ? 'stop' : 'microphone'}
          variant={isOn ? 'danger' : 'secondary'}
          data-gap={`voice-${lang}`}
          label={t(isOn ? S.stop : S.recordIn, { language })}
          loading={recording.state === 'starting' || recording.state === 'saving'}
          onClick={() => void (isOn ? recording.keep() : recording.start())}
        />
        {!isOn && (
          <Menu
            label={t(S.moreVoice, { language })}
            align="end"
            trigger={<IconButton icon="more" label={t(S.moreVoice, { language })} loading={place.isBusy} />}
            entries={[
              { label: t(S.uploadSound), icon: 'upload', onSelect: place.choose },
              file && { label: t(S.removeVoice), icon: 'trash', danger: true, onSelect: () => onChange(undefined) },
            ]}
          />
        )}
        {isOn ? <RecordingMeter recording={recording} /> : <small>{file ? heard : t(canSpeak ? S.deviceVoice : S.noVoice)}</small>}
        {place.input}
      </div>
      {recording.state === 'failed' && <RecordingFailed recording={recording} />}
    </>
  );
}
