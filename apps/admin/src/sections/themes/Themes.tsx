import { useMemo } from 'react';
import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Badge, EmptyState, LinkButton } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { useListTools } from '../../parts/useListTools.tsx';
import { useSpot } from '../categories/spot.ts';
import { P, S } from './strings.ts';
import { ThemeLook } from './ThemeLook.tsx';

export function Screen() {
  const { t, tn, lang } = useLocale();
  const items = useItems('theme');
  const activities = useItems('activity');
  const sorted = useMemo(() => [...items].sort((a, b) => t(a.data.name).localeCompare(t(b.data.name), lang)), [items, t, lang]);
  const { found, tools, nothing } = useListTools(sorted);
  useSpot('themes');
  const add = (
    <LinkButton variant="primary" icon="plus" href="#/themes/new">
      {t(S.add)}
    </LinkButton>
  );
  if (items.length === 0) return <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} action={add} />;
  return (
    <Page title={t(APP.themes)} description={t(S.text)} actions={add}>
      {tools}
      {found.length === 0 ? (
        nothing
      ) : (
        <ul className="card-grid theme-grid">
          {found.map(({ id, data, status }) => {
            const games = activities.filter((activity) => activity.data.scene.themeId === id).length;
            return (
              <li key={id}>
                <a className="item-card theme-card" href={`#${editorPath('theme', id)}`} data-off={!data.enabled || undefined}>
                  <ThemeLook theme={data} />
                  <span className="item-card-text">
                    <strong>{t(data.name) || id}</strong>
                    <span>{games > 0 ? tn(P.games, games) : t(S.unused)}</span>
                  </span>
                  {status !== 'published' ? <StatusBadge status={status} /> : !data.enabled && <Badge>{t(S.off)}</Badge>}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
