import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useConfirm } from '@zero1/ui';
import { changeOf } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { P, S } from './strings.ts';

/** Puts an island on the map or takes it off, saved at once. Taking off a world with games says first what that means. */
export function useSwitchWorld() {
  const { t, tn } = useLocale();
  const confirm = useConfirm();
  const { run } = useChanges();
  return async (world: AdminItem<'world'>, enabled: boolean, games: number) => {
    const name = t(world.data.name) || world.id;
    if (!enabled && games > 0 && !(await confirm({ title: t(S.offTitle, { name }), message: tn(P.off, games), confirmLabel: t(S.takeOff), icon: 'worlds' }))) return;
    await run({ change: [changeOf(world, (data) => ({ ...data, enabled }))] }, t(enabled ? S.turnedOn : S.turnedOff, { name }));
  };
}
