import { Mascot } from '@zero1/art';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { EmptyState, LinkButton } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { momentText } from '../../parts/dates.ts';
import { ItemCard } from '../../parts/ItemCard.tsx';
import { Page } from '../../parts/Page.tsx';
import { P } from '../../parts/strings.ts';
import { useListTools } from '../../parts/useListTools.tsx';
import { S } from './strings.ts';

export function Screen() {
  const { t, tn, lang } = useLocale();
  const library = useLibrary();
  const items = useItems('collection');
  const { found, tools, nothing } = useListTools(items);
  const season = ({ from, to }: { from: string; to: string }) => [from, to].map((day) => momentText(`2028-${day}T12:00:00`, lang, { day: 'numeric', month: 'short' })).join(' – ');
  const add = (
    <LinkButton variant="primary" icon="plus" href="#/collections/new">
      {t(S.add)}
    </LinkButton>
  );
  if (items.length === 0) return <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} action={add} />;
  return (
    <Page title={t(S.title)} description={t(S.text)} actions={add}>
      {tools}
      {found.length === 0 ? (
        nothing
      ) : (
        <ul className="card-grid">
          {found.map((item) => (
            <li key={item.id}>
              <ItemCard
                item={item}
                color={item.data.color}
                look={item.data.resourceIds.slice(0, 3).map((id) => (
                  <Picture key={id} resource={library.resource(id)} alt="" still />
                ))}
                detail={[tn(P.pictures, item.data.resourceIds.length), item.data.season && season(item.data.season)].filter(Boolean).join(' · ')}
              />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
