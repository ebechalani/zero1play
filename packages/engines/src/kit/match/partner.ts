import { useState } from 'react';
import type { StageApi } from '@zero1/engine-sdk';
import type { Partner } from './match.ts';

/** An activity keeps its `api` through all of its rounds, so this lasts exactly as long as the activity. */
const CHOSEN = new WeakMap<StageApi, Partner>();

/** Against whom the child plays. The next rounds of the activity remember it. */
export function usePartner(api: StageApi): [Partner, (partner: Partner) => void] {
  const [partner, setPartner] = useState<Partner>(() => CHOSEN.get(api) ?? 'friend');
  const choose = (next: Partner) => {
    CHOSEN.set(api, next);
    setPartner(next);
  };
  return [partner, choose];
}
