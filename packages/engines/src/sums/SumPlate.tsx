import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { S } from './strings.ts';

export interface SlotProps {
  /** What was found out. */
  value?: number | null;
  /** The digits so far. */
  typed?: string;
  refused?: number | null;
  /** The question is about this one. The others are only empty. */
  isAsked?: boolean;
}

/** The place of a number that is not known yet. */
export function Slot({ value = null, typed = '', refused = null, isAsked = true }: SlotProps) {
  const { t, n } = useLocale();
  const state = value !== null ? 'right' : refused !== null ? 'refused' : typed ? 'typed' : isAsked ? 'asked' : 'later';
  const shown = value ?? refused ?? (typed ? Number(typed) : null);
  return (
    <span className="sm-slot" data-state={state}>
      <b key={`${state}${shown}`}>{shown !== null ? n(shown) : isAsked ? t(S.unknown) : ''}</b>
      {state === 'right' && <Icon name="check" />}
    </span>
  );
}

/** Width of a sum with these numbers and so many signs, in sizes of a letter. The answer has a place with an edge. */
export const widthOf = (numbers: readonly number[], signs: number) => 1.9 + 0.6 * Math.max(1.6, String(numbers.at(-1)).length) + numbers.slice(0, -1).reduce((sum, value) => sum + 0.6 * String(value).length, 0) + signs * 1.12;

/** A sum on a plate of vinyl, from left to right in every language. Who touches it hears it. */
export function SumPlate({ label, ems, onHear, id, children }: { label: string; ems: number; onHear?(): void; id?: string | number; children: ReactNode }) {
  const press = usePress<HTMLButtonElement>(() => onHear?.());
  return (
    <button type="button" className="sm-plate" dir="ltr" aria-label={label} style={{ '--ems': ems.toFixed(2) } as CSSProperties} {...press}>
      <span key={id} className="sm-plate-sum">
        {children}
      </span>
    </button>
  );
}
