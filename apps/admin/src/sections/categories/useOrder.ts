import { useEffect, useMemo, useRef, useState } from 'react';
import type { AdminItem } from '@zero1/core';
import { defineStrings, useLocale } from '@zero1/i18n';
import { moved } from '@zero1/studio';
import { changeOf } from './changes.ts';
import { useChanges } from './useChanges.ts';

const S = defineStrings('admin.order', { saved: { en: 'The new order is saved', fr: 'Le nouvel ordre est enregistré', ar: 'حُفظ الترتيب الجديد' } });

/** Several steps with the arrow keys are one new order. */
const PAUSE = 700;

/** The kinds whose items have an order of their own. */
type Ordered = 'world' | 'category' | 'activity' | 'reward' | 'template';

/** Items in the order that somebody gives them. A new order is saved as soon as nobody moves anything for a moment. */
export function useOrder<K extends Ordered>(items: readonly AdminItem<K>[]): { ordered: AdminItem<K>[]; move(from: number, to: number): void } {
  const { t } = useLocale();
  const { run } = useChanges();
  const [wanted, setWanted] = useState<readonly string[] | null>(null);
  const ordered = useMemo(
    () => (wanted ? [...items].sort((a, b) => wanted.indexOf(a.id) - wanted.indexOf(b.id)) : [...items]),
    [items, wanted],
  );

  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; save(): void } | null>(null);
  useEffect(
    () => () => {
      if (!waiting.current) return;
      clearTimeout(waiting.current.timer);
      waiting.current.save();
    },
    [],
  );
  const move = (from: number, to: number) => {
    const next = moved(ordered, from, to);
    const ids = next.map(({ id }) => id);
    setWanted(ids);
    if (waiting.current) clearTimeout(waiting.current.timer);
    const save = async () => {
      waiting.current = null;
      await run({ change: next.map((item, order) => changeOf<Ordered>(item, (data) => ({ ...data, order }))) }, t(S.saved));
      // The rows stay where they are until the saved order is the same, also when somebody goes on meanwhile.
      setWanted((now) => (now === ids ? null : now));
    };
    waiting.current = { timer: setTimeout(() => void save(), PAUSE), save: () => void save() };
  };
  return { ordered, move };
}
