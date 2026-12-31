import { hasText, LANG_INFO, LANGS, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Chip, Field, LocalizedField, TextArea } from '@zero1/ui';
import { useEditor } from './context.ts';
import { linesOf, unnamed, withLines } from './draft.ts';
import { Fold } from './Fold.tsx';
import { S } from './strings.ts';
import { VoiceRecorder } from './VoiceRecorder.tsx';

/** Everything the child reads and hears, in every language of the game. */
export function WordsPanel() {
  const editor = useEditor();
  const { activity, engine, config, change, lang, setLang, library, complete } = editor;
  const { t } = useLocale();
  const { feedback } = activity;
  const { dir } = LANG_INFO[lang];
  const feedbackField = (kind: 'correct' | 'retry', label: string) => (
    <TextArea
      label={label}
      lang={lang}
      dir={dir}
      rows={3}
      value={linesOf(feedback[kind], lang)}
      onChange={(lines) => change((now) => ({ ...now, feedback: { ...now.feedback, [kind]: withLines(now.feedback[kind], lang, lines) } }), `${kind}:${lang}`)}
    />
  );
  const languages = LANGS.map((one) => ({ one, on: activity.languages.includes(one) }));
  const nameless = unnamed(editor, library);
  return (
    <>
      <LocalizedField
        label={t(S.title)}
        value={activity.title}
        onChange={(title: LocalizedText) => change((now) => ({ ...now, title }), `title:${lang}`)}
        lang={lang}
        onLang={setLang}
        maxLength={80}
      />
      <LocalizedField
        label={t(S.instruction)}
        help={t(S.instructionHelp)}
        multiline
        rows={2}
        value={activity.instructions}
        placeholder={engine.instructions(config, activity.difficulty)}
        onChange={(instructions: LocalizedText) => change((now) => ({ ...now, instructions }), `instructions:${lang}`)}
        lang={lang}
        onLang={setLang}
        maxLength={160}
      />
      <Field group label={`${t(S.voice)} (${LANG_INFO[lang].nativeName})`}>
        <VoiceRecorder key={lang} value={activity.voice[lang]} onChange={(file) => change((now) => ({ ...now, voice: { ...now.voice, [lang]: file } }))} />
      </Field>
      <Field group label={t(S.languages)} help={t(S.languagesText)}>
        <div className="ed-chips">
          {languages.map(({ one, on }) => (
            <Chip
              key={one}
              label={LANG_INFO[one].nativeName}
              selected={on}
              // One language has to stay.
              disabled={on && activity.languages.length === 1}
              onSelect={() => {
                change((now) => ({ ...now, languages: LANGS.filter((other) => (other === one ? !on : now.languages.includes(other))) }));
                if (!on) setLang(one);
              }}
            />
          ))}
        </div>
      </Field>
      {nameless.length > 0 && (
        <button type="button" className="ed-link" onClick={() => complete(nameless.map(({ resourceId, langs }) => ({ resourceId, fields: langs.map((one) => ({ kind: 'name', lang: one })) })))}>
          {t(S.addNames)}
        </button>
      )}
      <Fold label={t(S.ownWords)} open={[...feedback.correct, ...feedback.retry].some((text) => hasText(text, lang))}>
        <p className="ed-note">{t(S.onePerLine)}</p>
        {feedbackField('correct', t(S.praise))}
        {feedbackField('retry', t(S.encourage))}
      </Fold>
    </>
  );
}
