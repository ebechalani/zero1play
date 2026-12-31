// Fractions and numbers with tenths, written large. They are read from left to right in every language.
import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { splitTenths, type Fraction } from './amounts.ts';
import { pointOf } from './words.ts';

export function Frac({ above, below }: Fraction) {
  const { n } = useLocale();
  return (
    <span className="fx-frac" dir="ltr">
      <b>{n(above)}</b>
      <i />
      <b>{n(below)}</b>
    </span>
  );
}

/** The whole bars and the slices have the colours that they have on the tray. */
export function Decimal({ tenths, tone = 'a' }: { tenths: number; tone?: 'a' | 'b' }) {
  const locale = useLocale();
  const { wholes, slices } = splitTenths(tenths);
  return (
    <span className="fx-decimal" dir="ltr" data-tone={tone}>
      <b>{locale.n(wholes)}</b>
      <i>{pointOf(locale)}</i>
      <b data-tenths>{locale.n(slices)}</b>
    </span>
  );
}

/** What is to be done, on a plate. Whoever touches it hears it. */
export function Goal({ label, words, onHear, children }: { label: string; words?: string; onHear(): void; children: ReactNode }) {
  const press = usePress<HTMLButtonElement>(onHear);
  return (
    <button type="button" className="fx-goal" aria-label={label} {...press}>
      <span className="fx-goal-number">{children}</span>
      {words && <span className="fx-goal-words">{words}</span>}
      <Icon name="sound" className="fx-goal-sound" />
    </button>
  );
}
