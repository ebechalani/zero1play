import { useState } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Panel } from '@zero1/ui';
import { KINDS } from '../../parts/strings.ts';
import { ItemRow } from './ItemRow.tsx';
import { More } from './More.tsx';
import { R, RP } from './strings.ts';

const FIRST = 4;
const STEP = 60;

/** What does not go out, and why. Otherwise somebody would look for it in the app. */
export function LeftBehind({ drafts, homeless }: { drafts: readonly AdminItem[]; homeless: readonly AdminItem[] }) {
  const { t, tn } = useLocale();
  if (drafts.length + homeless.length === 0) return null;
  return (
    <Panel title={t(R.staysTitle)} description={t(R.staysText)}>
      {homeless.length > 0 && <Some title={t(R.homeless)} text={t(R.homelessText)} items={homeless} />}
      {drafts.length > 0 && <Some title={tn(RP.drafts, drafts.length)} text={t(R.draftsText)} items={drafts} />}
    </Panel>
  );
}

function Some({ title, text, items }: { title: string; text: string; items: readonly AdminItem[] }) {
  const { t } = useLocale();
  const [shown, setShown] = useState(FIRST);
  return (
    <section className="changes">
      <h3>{title}</h3>
      <p className="quiet">{text}</p>
      <ul className="change-rows">
        {items.slice(0, shown).map((item) => (
          <li key={`${item.kind}:${item.id}`}>
            <ItemRow kind={item.kind} id={item.id} item={item} detail={[t(KINDS[item.kind]), item.updatedBy]} />
          </li>
        ))}
      </ul>
      <More of={items.length} shown={shown} first={FIRST} step={STEP} onShow={setShown} />
    </section>
  );
}
