import type { CSSProperties } from 'react';
import { Icon, Img } from '@zero1/art';
import { CORE_PACK_ID, type AdminItem, type FileRef, type PackChange } from '@zero1/core';
import { Picture, useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { formatBytes, Panel } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { editorPath } from '../../app/nav.ts';
import './items.css';
import { R, RP } from './strings.ts';

/** What the devices of the children will load. */
export function PackChanges({ packs }: { packs: readonly PackChange[] }) {
  const { t, tn } = useLocale();
  const items = useItems('pack');
  const changed = packs.filter((pack) => pack.change !== 'unchanged');
  const others = packs.length - changed.length;
  if (changed.length === 0) return null;
  return (
    <Panel title={t(R.packs)} description={t(R.packsText)} footer={others > 0 && tn(RP.unchangedPacks, others)}>
      <ul className="pack-changes">
        {changed.map((pack) => (
          <li key={pack.id}>
            <PackRow pack={pack} item={items.find((item) => item.id === pack.id)} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function PackRow({ pack, item }: { pack: PackChange; item: AdminItem<'pack'> | undefined }) {
  const { t, n, lang } = useLocale();
  const { id, name, change, fromVersion, toVersion, downloadBytes } = pack;
  const text = { new: t(R.packNew), updated: t(R.packUpdated, { from: n(fromVersion ?? 0), to: n(toVersion ?? 0) }), removed: t(R.packRemoved), unchanged: '' }[change];
  const content = (
    <>
      <PackLook id={id} color={item?.data.color} coverId={item?.data.coverId ?? item?.data.resourceIds[0]} />
      <span className="item-row-text">
        <strong>{t(name)}</strong>
        <small>{text}</small>
      </span>
      {change !== 'removed' && <span className="pack-size">{formatBytes(downloadBytes, lang)}</span>}
    </>
  );
  return item ? (
    <a className="item-row" href={`#${editorPath('pack', id)}`}>
      {content}
    </a>
  ) : (
    <span className="item-row">{content}</span>
  );
}

/** The toy box of a pack, as it stands on the shelf of the app. */
export function PackLook({ id, color, coverId, cover }: { id: string; color: string | undefined; coverId?: string | null; cover?: FileRef | null }) {
  const library = useLibrary();
  const picture = library.resource(coverId ?? '');
  const { url } = useFileUrl(cover);
  return (
    <span className="pack-look" style={{ '--pack': color } as CSSProperties} aria-hidden>
      <span>{url ? <Img src={url} alt="" /> : picture ? <Picture resource={picture} alt="" still /> : <Icon name={id === CORE_PACK_ID ? 'one' : 'packs'} />}</span>
    </span>
  );
}
