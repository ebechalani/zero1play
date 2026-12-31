import type { MouseEvent } from 'react';
import { Icon } from '@zero1/art';
import type { Difficulty } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Chip, Field, LinesField, NumberField, RadioCards, SelectField, Toggle } from '@zero1/ui';
import { isMainChoice, isOwn, type Setting, type Settings } from './presets.ts';
import { S } from './strings.ts';

export interface SettingControlProps {
  setting: Setting;
  level: Difficulty;
  now: Settings;
  usual: Settings;
  onChange(value: unknown): void;
  /** For a table, where the label stands at the beginning of the row. Readers hear this one. */
  hiddenLabel?: string;
}

/** One setting, the way the engine describes it. When it is not as usual, it can be put back. */
export function SettingControl(props: SettingControlProps) {
  const { setting, level, now, usual, onChange } = props;
  const { t, n } = useLocale();
  const words = (value: unknown): string => {
    if (setting.type === 'number') return n(value as number);
    if (setting.type === 'lines') return t(S.word, { value: (value as string[]).join(' · ') || '–' });
    const names = setting.type === 'toggle' ? [t(value ? S.valueOn : S.valueOff)] : [value].flat().map((one) => t(setting.options.find((option) => option.value === one)?.label));
    return t(S.word, { value: names.join(' · ') });
  };
  const putBack = ({ currentTarget }: MouseEvent) => {
    // The button goes away, and the keyboard stays with the setting.
    currentTarget.parentElement!.querySelector<HTMLElement>('input, select, textarea, .z1-chip-main')?.focus();
    onChange(setting.get(usual, level));
  };
  return (
    <div className="setting" data-type={setting.type}>
      <Control {...props} />
      {isOwn(setting, now, usual, level) && (
        <button type="button" className="setting-back" onClick={putBack}>
          <Icon name="undo" />
          {t(S.backTo, { value: words(setting.get(usual, level)) })}
        </button>
      )}
    </div>
  );
}

function Control({ setting, level, now, onChange, hiddenLabel }: SettingControlProps) {
  const { t } = useLocale();
  const texts = hiddenLabel ? { label: hiddenLabel, hideLabel: true } : { label: t(setting.label), help: setting.help && t(setting.help) };
  switch (setting.type) {
    case 'toggle':
      return <Toggle row={!hiddenLabel} {...texts} checked={setting.get(now, level)} onChange={onChange} />;
    case 'number':
      return <NumberField {...texts} min={setting.min} max={setting.max} step={setting.step} value={setting.get(now, level)} onChange={onChange} />;
    case 'choice': {
      const field = { ...texts, value: setting.get(now, level), onChange, options: setting.options.map(({ value, label }) => ({ value, label: t(label) })) };
      return isMainChoice(setting) ? <RadioCards {...field} columns={2} /> : <SelectField {...field} />;
    }
    case 'lines':
      return <LinesField {...texts} lines={setting.lines} letters={setting.letters} placeholder={t(setting.example)} value={setting.get(now, level)} onChange={onChange} />;
    case 'multi': {
      const chosen = setting.get(now, level);
      return (
        <Field group {...texts}>
          <div className="setting-chips">
            {setting.options.map(({ value, label }) => (
              <Chip key={value} label={t(label)} selected={chosen.includes(value)} onSelect={(isOn) => onChange(isOn ? [...chosen, value] : chosen.filter((one) => one !== value))} />
            ))}
          </div>
        </Field>
      );
    }
  }
}
