// Questions that several kinds of items have in common.
import type { ReactNode } from 'react';
import { LANG_INFO, LANGS, type AgeRange, type Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Checkbox, Field, NumberField, SelectField, Toggle } from '@zero1/ui';
import { S } from './strings.ts';

const YOUNGEST = 3;
const OLDEST = 12;

export function AgeField({ value: [from, to], onChange }: { value: AgeRange; onChange(ages: AgeRange): void }) {
  const { t } = useLocale();
  return (
    <Field label={t(S.ages)} group>
      <div className="field-pair">
        <NumberField label={t(S.youngest)} min={YOUNGEST} max={to} unit={t(S.years)} value={from} onChange={(age) => onChange([age, to])} />
        <NumberField label={t(S.oldest)} min={from} max={OLDEST} unit={t(S.years)} value={to} onChange={(age) => onChange([from, age])} />
      </div>
    </Field>
  );
}

/** At least one language always stays on. */
export function LanguagesField({ value, onChange, help }: { value: readonly Lang[]; onChange(langs: Lang[]): void; help?: ReactNode }) {
  const { t } = useLocale();
  return (
    <Field label={t(S.languages)} help={help} group>
      <div className="field-row">
        {LANGS.map((lang) => (
          <Checkbox
            key={lang}
            label={LANG_INFO[lang].nativeName}
            checked={value.includes(lang)}
            disabled={value.length === 1 && value[0] === lang}
            onChange={(on) => onChange(LANGS.filter((other) => (other === lang ? on : value.includes(other))))}
          />
        ))}
      </div>
    </Field>
  );
}

type Season = { from: string; to: string };
const two = (value: number) => String(value).padStart(2, '0');

/** A part of the year, such as 1 December to 6 January. Days are written `MM-DD`. */
export function SeasonField({ value, onChange }: { value: Season | null | undefined; onChange(season: Season | null): void }) {
  const { t } = useLocale();
  return (
    <>
      <Toggle label={t(S.season)} help={t(S.seasonHelp)} checked={Boolean(value)} onChange={(on) => onChange(on ? { from: '12-01', to: '01-06' } : null)} />
      {value && (
        <div className="field-pair">
          <DayField label={t(S.firstDay)} value={value.from} onChange={(from) => onChange({ ...value, from })} />
          <DayField label={t(S.lastDay)} value={value.to} onChange={(to) => onChange({ ...value, to })} />
        </div>
      )}
    </>
  );
}

function DayField({ label, value, onChange }: { label: string; value: string; onChange(day: string): void }) {
  const { t, lang } = useLocale();
  const [month, day] = value.split('-').map(Number);
  // A leap year, so that 29 February exists.
  const daysIn = (which: number) => new Date(2028, which, 0).getDate();
  const names = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-LB' : lang, { month: 'long' });
  return (
    <Field label={label} group>
      <div className="field-day">
        <SelectField label={t(S.day)} hideLabel value={String(day)} onChange={(next) => onChange(`${two(month)}-${two(Number(next))}`)} options={Array.from({ length: daysIn(month) }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} />
        <SelectField
          label={t(S.month)}
          hideLabel
          value={String(month)}
          onChange={(next) => onChange(`${two(Number(next))}-${two(Math.min(day, daysIn(Number(next))))}`)}
          options={Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: names.format(new Date(2028, i, 1)) }))}
        />
      </div>
    </Field>
  );
}
