import type { AgeRange } from '@zero1/core';
import { useLocale, YEARS } from '@zero1/i18n';
import { Field, SelectField } from '@zero1/ui';
import { S } from './strings.ts';

const AGES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** For which ages something is made. The two ends never cross. */
export function AgesField({ value: [from, to], onChange }: { value: AgeRange; onChange(ages: AgeRange): void }) {
  const { t, tn } = useLocale();
  const ages = AGES.map((age) => ({ value: String(age), label: tn(YEARS, age) }));
  return (
    <Field group label={t(S.ages)}>
      <div className="ed-ages">
        <SelectField label={t(S.from)} value={String(from)} onChange={(age) => onChange([Number(age), Math.max(to, Number(age))])} options={ages} />
        <SelectField label={t(S.to)} value={String(to)} onChange={(age) => onChange([Math.min(from, Number(age)), Number(age)])} options={ages} />
      </div>
    </Field>
  );
}
