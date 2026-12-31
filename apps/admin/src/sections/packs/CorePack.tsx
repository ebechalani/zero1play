import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useStore } from 'zustand';
import type { AdminItem, ItemKind } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, formatBytes, IconButton, Panel } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { nameOf } from '../../app/workspace.ts';
import { S as K } from '../../parts/strings.ts';
import { useChangeItems } from '../../parts/useChangeItems.ts';
import { usePackContent } from '../activities/inspector/index.ts';
import { S as A } from '../activities/strings.ts';
import { useFromTop } from '../library/shelf.ts';
import { ItemLook } from '../releases/ItemLook.tsx';
import { COUNTED } from '../releases/kinds.ts';
import { R } from '../releases/strings.ts';
import { CORE_COLOR, homeless } from './contents.ts';
import { PackBox } from './PackBox.tsx';
import { S } from './strings.ts';

/** What every app has from the start. There is nothing to edit: everything in it says so itself. */
export function CorePack() {
  const { t, tn, n, lang } = useLocale();
  const navigate = useNavigate();
  const workspace = useWorkspace();
  const items = useStore(workspace, (state) => state.items);
  const { content } = usePackContent(null);
  const worlds = useItems('world').filter(({ status }) => status === 'published');
  const left = useMemo(() => homeless({ items }), [items]);
  useFromTop();
  const rows: [ItemKind, number, string][] = content
    ? [
        ['resource', content.resourceIds.length, '/library'],
        ['activity', content.activityIds.length, '/activities'],
        ['sequence', content.sequenceIds.length, '/lessons'],
        ['mission', content.missionIds.length, '/lessons'],
        ['world', worlds.length, '/worlds'],
      ]
    : [];
  return (
    <div className="page core-pack">
      <header className="page-head">
        <IconButton icon="back" label={t(K.back)} onClick={() => void navigate('/packs')} />
        <div>
          <h1>{t(S.core)}</h1>
          <p>{t(S.coreShort)}</p>
        </div>
      </header>
      <section className="pack-preview">
        <span className="pack-stand">
          <PackBox name={t(S.core)} color={CORE_COLOR} cover={null} />
        </span>
        <div>
          <h2>{t(S.content)}</h2>
          <ul className="core-counts">
            {rows.map(([kind, count, path]) => (
              <li key={kind}>
                <a href={`#${path}`}>{tn(COUNTED[kind], count)}</a>
              </li>
            ))}
          </ul>
          <p>
            <strong>{content ? formatBytes(content.bytes, lang) : t(S.counting)}</strong>
          </p>
          <p>{t(S.coreText)}</p>
        </div>
      </section>
      <Panel title={t(S.coreHow)}>
        <ol className="core-how">
          {[S.coreHow1, S.coreHow2, S.coreHow3].map((step, i) => (
            <li key={step.id}>
              <i aria-hidden>{n(i + 1)}</i>
              {t(step)}
            </li>
          ))}
        </ol>
        <p className="quiet">{t(S.coreBrings)}</p>
      </Panel>
      {left.length > 0 && (
        <Panel title={t(A.needsHome)} description={t(S.homelessText)}>
          <ul className="core-left">
            {left.map((item) => (
              <li key={`${item.kind}:${item.id}`}>
                <Homeless item={item} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function Homeless({ item }: { item: AdminItem }) {
  const { t, tn } = useLocale();
  const { kind, id } = item;
  const change = useChangeItems(kind, (count) => tn(COUNTED[kind], count));
  return (
    <>
      <ItemLook kind={kind} item={item} />
      <a href={`#${editorPath(kind, id)}`}>{t(nameOf(kind, item.data)) || t(R.untitled)}</a>
      <Button size="sm" onClick={() => void change([id], (now) => ({ ...now, inCore: true }))}>
        {t(S.forEverybody)}
      </Button>
    </>
  );
}
