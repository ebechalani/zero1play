import type { Profile } from '@zero1/core';
import { useCompanions } from '../../../parts/CompanionPicker.tsx';

/** Who comes along with this child. Somebody that an administrator has taken out of the library is replaced by Zero. */
export function useCompanion({ companion }: Profile) {
  const companions = useCompanions();
  return companions.find(({ id }) => id === companion) ?? companions[0];
}
