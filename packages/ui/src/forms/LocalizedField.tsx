import { useId, useState, type ReactNode } from 'react';
import { hasText, LANG_INFO, LANGS, type Lang, type LocalizedText } from '@zero1/core';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { moveBetweenTabs } from '../data/Tabs.tsx';
import { S } from '../strings.ts';
import { Field, type FieldTexts } from './Field.tsx';
import { GrowingText } from './GrowingText.tsx';
import { InputBox } from './InputBox.tsx';
import { CharactersLeft } from './TextField.tsx';

export interface LocalizedFieldProps extends FieldTexts {
  value: LocalizedText;
  onChange(value: LocalizedText): void;
  /** `tabs` shows one language at a time, `stack` all of them below each other. */
  layout?: 'tabs' | 'stack';
  /** Several lines. */
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: LocalizedText;
  /** The language in front, when the screen wants to decide. Otherwise the field starts with the interface language. */
  lang?: Lang;
  onLang?(lang: Lang): void;
  /** A control inside the field, for example to record the text. */
  end?(lang: Lang): ReactNode;
  disabled?: boolean;
  className?: string;
}

/** One text in English, French and Arabic. A ring next to each language fills up when its text is there. */
export function LocalizedField(props: LocalizedFieldProps) {
  const { label, help, error, optional, hideLabel, className, value, onChange, layout = 'tabs', end } = props;
  const { multiline = false, rows = 3, maxLength, placeholder, disabled } = props;
  const { t, lang: interfaceLang } = useLocale();
  const id = useId();
  const [own, setOwn] = useState<Lang>(interfaceLang);
  const active = props.lang ?? own;

  const write = (lang: Lang, text: string) => {
    const next = { ...value };
    if (text) next[lang] = text;
    else delete next[lang];
    onChange(next);
  };
  const state = (lang: Lang) => t(hasText(value, lang) ? S.languageFilled : S.languageMissing, { language: LANG_INFO[lang].nativeName });
  const show = (lang: Lang) => {
    setOwn(lang);
    props.onLang?.(lang);
  };

  const input = (lang: Lang, control: { id?: string; 'aria-describedby': string | undefined; 'aria-invalid': true | undefined }, name: string) => {
    const Input = multiline ? GrowingText : 'input';
    return (
      <Input
        // A fresh element per language, so that undo never brings back the text of another one.
        key={lang}
        {...control}
        aria-labelledby={name}
        lang={lang}
        dir={LANG_INFO[lang].dir}
        rows={multiline ? rows : undefined}
        maxLength={maxLength}
        placeholder={placeholder?.[lang]}
        disabled={disabled}
        value={value[lang] ?? ''}
        onChange={(event) => write(lang, event.target.value)}
      />
    );
  };

  if (layout === 'stack') {
    return (
      <Field group {...{ label, help, error, optional, hideLabel, className }}>
        {(control) => (
          <div className="z1-langs-stack">
            {LANGS.map((lang) => (
              <InputBox key={lang} data-multiline={multiline || undefined}>
                <span className="z1-lang" id={`${id}-${lang}`} data-filled={hasText(value, lang) || undefined}>
                  <LangMark lang={lang} name={state(lang)} />
                </span>
                {input(lang, { 'aria-describedby': control['aria-describedby'], 'aria-invalid': control['aria-invalid'] }, `${id}-${lang}`)}
                {end?.(lang)}
              </InputBox>
            ))}
          </div>
        )}
      </Field>
    );
  }

  const tabs = (
    <span role="tablist" aria-label={label} className="z1-langs" onKeyDown={moveBetweenTabs}>
      {LANGS.map((lang) => (
        <button
          key={lang}
          type="button"
          role="tab"
          id={`${id}-${lang}`}
          aria-selected={lang === active}
          aria-controls={`${id}-panel`}
          tabIndex={lang === active ? 0 : -1}
          className="z1-lang"
          data-filled={hasText(value, lang) || undefined}
          onClick={() => show(lang)}
        >
          <LangMark lang={lang} name={state(lang)} />
        </button>
      ))}
    </span>
  );
  return (
    <Field {...{ label, help, error, optional, hideLabel, className }} aside={tabs}>
      {(control) => (
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${active}`} className="z1-langs-panel">
          <InputBox data-multiline={multiline || undefined}>
            {input(active, control, `${control.id}-label ${id}-${active}`)}
            {end?.(active)}
          </InputBox>
          <span className="z1-langs-left">
            <CharactersLeft value={value[active] ?? ''} max={maxLength} />
          </span>
        </div>
      )}
    </Field>
  );
}

function LangMark({ lang, name }: { lang: Lang; name: string }) {
  return (
    <>
      <span className="z1-lang-mark">
        <Icon name="check" />
      </span>
      <span aria-hidden data-lang={lang}>
        {LANG_INFO[lang].shortName}
      </span>
      <span className="sr-only">{name}</span>
    </>
  );
}
