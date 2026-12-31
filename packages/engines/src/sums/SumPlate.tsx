import type { ReactNode } from 'react';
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

/** A sum on a plate of vinyl, from left to right in every language. Who touches it hears it. */
export function SumPlate({ label, onHear, id, children }: { label: string; onHear?(): void; id?: string | number; children: ReactNode }) {
  const press = usePress<HTMLButtonElement>(() => onHear?.());
  return (
    <button type="button" className="sm-plate" dir="ltr" aria-label={label} {...press}>
      <span key={id} className="sm-plate-sum">
        {children}
      </span>
    </button>
  );
}
