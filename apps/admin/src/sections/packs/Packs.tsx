import { useCallback, useMemo, useState } from 'react';
import { Icon, Mascot } from '@zero1/art';
import { CORE_PACK_ID, type AdminItem } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { moved, SortableList } from '@zero1/studio';
import { Button, Dialog, EmptyState, formatBytes, LinkButton } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { useChangeItems } from '../../parts/useChangeItems.ts';
import { usePackContent } from '../activities/inspector/index.ts';
import { useSpot } from '../categories/spot.ts';
import { S as C } from '../categories/strings.ts';
import { S as LESSONS } from '../lessons/strings.ts';
import { S as L } from '../library/strings.ts';
import { COUNTED } from '../releases/kinds.ts';
import { R } from '../releases/strings.ts';
import { P as W } from '../worlds/strings.ts';
import { CORE_COLOR, inOrder } from './contents.ts';
import { PackBox } from './PackBox.tsx';
import { P, S } from './strings.ts';

export function Screen() {
  const { t } = useLocale();
  const items = useItems('pack');
  const packs = useMemo(() => inOrder(items), [items]);
  const [isSorting, setIsSorting] = useState(false);
  useSpot('packs');
  const add = (
    <LinkButton variant="primary" icon="plus" href="#/packs/new">
      {t(R.packNew)}
    </LinkButton>
  );
  return (
    <Page title={t(APP.packs)} description={t(S.text)} actions={add} className="packs-page">
      <CoreCard />
      <section>
        <header className="packs-head">
          <h2>{t(S.toDownload)}</h2>
          {packs.length > 1 && (
            <Button size="sm" variant="quiet" icon="sort" onClick={() => setIsSorting(true)}>
              {t(L.order)}
            </Button>
          )}
        </header>
        {packs.length === 0 ? (
          <EmptyState illustration={<Mascot who="one" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} action={add} />
        ) : (
          <ul className="packs-shelf">
            {packs.map((pack) => (
              <li key={pack.id}>
                <PackCard item={pack} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <OrderDialog packs={packs} open={isSorting} onClose={() => setIsSorting(false)} />
    </Page>
  );
}

function CoreCard() {
  const { t, tn, lang } = useLocale();
  const { content } = usePackContent(null);
  return (
    <a className="pack-core" href={`#/packs/${CORE_PACK_ID}`}>
      <PackBox name={t(S.core)} color={CORE_COLOR} cover={null} />
      <span>
        <strong>{t(S.core)}</strong>
        <span>{t(S.coreShort)}</span>
        <span className="pack-core-facts">
          {content
            ? [tn(COUNTED.resource, content.resourceIds.length), tn(COUNTED.activity, content.activityIds.length), formatBytes(content.bytes, lang)].map((fact) => <b key={fact}>{fact}</b>)
            : t(S.counting)}
        </span>
      </span>
      <Icon name="forward" />
    </a>
  );
}

function PackCard({ item }: { item: AdminItem<'pack'> }) {
  const { t, tn, n, lang } = useLocale();
  const library = useLibrary();
  const { id, data, status } = item;
  const { content } = usePackContent(data);
  const [from, to] = data.ageRange;
  const errors = content?.problems.filter(({ level }) => level === 'error').length ?? 0;
  const cover = (data.coverId ? library.resource(data.coverId)?.image : null) ?? content?.cover;
  return (
    <a className="pack-card" href={`#${editorPath('pack', id)}`}>
      <PackBox name={t(data.name) || t(C.noName)} color={data.color} cover={cover} />
      <span className="pack-card-facts">
        <span>{content ? `${tn(W.games, content.activityIds.length)} · ${formatBytes(content.bytes, lang)}` : t(S.counting)}</span>
        <span>{t(LESSONS.ages, { from: n(from), to: n(to) })}</span>
      </span>
      {(status !== 'published' || errors > 0 || data.season) && (
        <span className="pack-card-signs">
          {status !== 'published' && <StatusBadge status={status} />}
          {data.season && (
            <span className="pack-card-season" title={t(S.onlySeason)}>
              <Icon name="calendar" />
              <span className="sr-only">{t(S.onlySeason)}</span>
            </span>
          )}
          {errors > 0 && (
            <span className="pack-card-problem">
              <Icon name="warning" />
              {tn(P.problems, errors)}
            </span>
          )}
        </span>
      )}
    </a>
  );
}

function OrderDialog({ packs, open, onClose }: { packs: readonly AdminItem<'pack'>[]; open: boolean; onClose(): void }) {
  const { t } = useLocale();
  const change = useChangeItems(
    'pack',
    useCallback(() => t(S.orderSaved), [t]),
  );
  const move = (from: number, to: number) => {
    const ids = moved(packs, from, to).map(({ id }) => id);
    void change(ids, (pack) => ({ ...pack, data: { ...pack.data, order: ids.indexOf(pack.id) } }));
  };
  return (
    <Dialog open={open} onClose={onClose} size="sm" title={t(S.orderTitle)} description={t(S.orderText)} footer={<Button variant="primary" onClick={onClose}>{t(L.done)}</Button>}>
      <div className="pack-order">
        <SortableList items={packs} keyOf={({ id }) => id} nameOf={({ data, id }) => t(data.name) || id} onMove={move}>
          {({ id, data, status }, _, handle) => (
            <div>
              {handle}
              <i style={{ background: data.color }} />
              <strong>{t(data.name) || id}</strong>
              {status !== 'published' && <StatusBadge status={status} />}
            </div>
          )}
        </SortableList>
      </div>
    </Dialog>
  );
}
