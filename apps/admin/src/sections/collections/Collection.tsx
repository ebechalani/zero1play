import { PICTURE_KINDS, zCollection } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { ColorSwatches, LocalizedField, Panel } from '@zero1/ui';
import { NotFound } from '../../app/failures.tsx';
import { SeasonField } from '../../parts/fields.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PicturesField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { S } from './strings.ts';

export function Screen() {
  const address = useItemId('col');
  return <CollectionPage key={address.id} {...address} />;
}

function CollectionPage({ id, isNew }: { id: string; isNew: boolean }) {
  const t = useT();
  const draft = useDraft('collection', id, isNew ? () => zCollection.parse({ id, name: {}, resourceIds: [] }) : undefined);
  if (!draft) return <NotFound back="/collections" />;
  const { data, change, problems } = draft;
  return (
    <ItemPage draft={draft} back="/collections" title={t(data.name) || t(S.add)}>
      <Panel title={t(S.look)}>
        <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(name) => change({ name })} error={problems.has('name') && t(K.missing)} />
        <ColorSwatches label={t(K.color)} custom value={data.color} onChange={(color) => change({ color })} />
        <SeasonField value={data.season} onChange={(season) => change({ season })} />
      </Panel>
      <Panel title={t(S.pictures)}>
        <PicturesField label={t(S.pictures)} hideLabel kinds={PICTURE_KINDS} max={1000} value={data.resourceIds} onChange={(resourceIds) => change({ resourceIds })} />
      </Panel>
    </ItemPage>
  );
}
