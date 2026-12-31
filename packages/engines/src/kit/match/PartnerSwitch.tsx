import { Icon } from '@zero1/art';
import { CharacterView, usePress } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import type { Partner } from './match.ts';
import { S } from './strings.ts';

export interface PartnerSwitchProps {
  partner: Partner;
  /** Id of the character. */
  friend: string;
  disabled: boolean;
  onChange(partner: Partner): void;
}

/** Against the friend on the screen, or against a real one beside the child: two places and a knob that slides. */
export function PartnerSwitch({ partner, friend, disabled, onChange }: PartnerSwitchProps) {
  const t = useT();
  const press = usePress(() => onChange(partner === 'friend' ? 'beside' : 'friend'));
  return (
    <button type="button" className="mt-switch" role="switch" aria-checked={partner === 'beside'} aria-label={t(S.withBeside)} data-partner={partner} disabled={disabled} {...press}>
      <i className="mt-knob" />
      <span>
        <CharacterView id={friend} still />
      </span>
      <span>
        <Icon name="profiles" />
      </span>
    </button>
  );
}
