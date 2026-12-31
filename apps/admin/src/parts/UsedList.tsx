import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { nameOf } from '../app/workspace.ts';
import { KINDS, P } from './strings.ts';

const SHOWN = 6;

/** Names what still uses something that is about to go. */
export function UsedList({ title, users }: { title: string; users: readonly AdminItem[] }) {
  const { t, tn } = useLocale();
  if (users.length === 0) return null;
  return (
    <>
      <strong>{title}</strong>
      <ul className="used-list">
        {users.slice(0, SHOWN).map((user) => (
          <li key={`${user.kind}:${user.id}`}>
            {t(nameOf(user.kind, user.data)) || user.id} <small>({t(KINDS[user.kind])})</small>
          </li>
        ))}
        {users.length > SHOWN && <li>{tn(P.more, users.length - SHOWN)}</li>}
      </ul>
    </>
  );
}
