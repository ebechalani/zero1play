import type { ReactNode } from 'react';
import { DropTarget, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Sign } from './stones.ts';
import { SignMark } from './StoneToy.tsx';
import { S } from './strings.ts';

interface MachineProps {
  signs: readonly Sign[];
  chosen: Sign | null;
  /** The sign of the hint. */
  hinted: Sign | null;
  /** A sign that does not fit shakes its head. All of them hop when the machine waits for one. */
  refused: Sign | 'all' | null;
  /** `melting`: the stones run together. `made`: the new one lies in the middle. */
  phase: 'open' | 'melting' | 'made';
  bowls: readonly [ReactNode, ReactNode];
  middle: ReactNode;
  onSign(sign: Sign): void;
}

/** Two bowls with the signs between them. Whatever lies in the bowls melts into one stone. */
export function Machine({ signs, chosen, hinted, refused, phase, bowls, middle, onSign }: MachineProps) {
  const { t, n } = useLocale();
  return (
    <div className="rc-machine" data-phase={phase} role="group" aria-label={t(S.machine)} dir="ltr">
      <span className="rc-machine-channel" aria-hidden />
      <DropTarget id="bowl-0" label={t(S.bowl, { n: n(1) })} className="rc-bowl" data-full={bowls[0] !== null || undefined}>{bowls[0]}</DropTarget>
      <div className="rc-signs" data-count={signs.length} role="group" aria-label={t(S.signs)}>
        {signs.map((sign) => (
          <SignButton
            key={sign}
            sign={sign}
            isOnly={signs.length === 1}
            state={refused === sign ? 'no' : refused === 'all' ? 'ask' : hinted === sign ? 'glow' : chosen === sign && signs.length > 1 ? 'chosen' : undefined}
            onPress={() => onSign(sign)}
          />
        ))}
      </div>
      <DropTarget id="bowl-1" label={t(S.bowl, { n: n(2) })} className="rc-bowl" data-full={bowls[1] !== null || undefined}>{bowls[1]}</DropTarget>
      <span className="rc-middle">{middle}</span>
    </div>
  );
}

function SignButton({ sign, isOnly, state, onPress }: { sign: Sign; isOnly: boolean; state: string | undefined; onPress(): void }) {
  const { t } = useLocale();
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <button type="button" className="rc-sign" data-sign={sign} data-state={state} aria-label={t(S[sign])} aria-pressed={isOnly ? undefined : state === 'chosen'} {...press}>
      <span><SignMark sign={sign} /></span>
    </button>
  );
}
