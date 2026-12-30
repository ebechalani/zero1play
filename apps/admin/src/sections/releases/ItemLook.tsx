import { Component, type CSSProperties, type ReactNode } from 'react';
import { Icon, Img } from '@zero1/art';
import type { Activity, AdminItem, ItemKind, Mission, Resource, Reward, Sequence } from '@zero1/core';
import { Picture, useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { ActivityCover, StoryCover } from '@zero1/player';
import { PresentPicture } from '@zero1/studio/editor/PresentField.tsx';
import { KIND_ICONS } from '../../parts/ItemLink.tsx';
import './items.css';

/** Games, lessons and stories have a cover, which is wider than a picture. */
export const hasCover = (kind: ItemKind) => kind === 'activity' || kind === 'sequence' || kind === 'mission';

/** What something looks like, small. Decoration beside its name. */
export function ItemLook({ kind, item }: { kind: ItemKind; item: AdminItem | undefined }) {
  const color = item && 'color' in item.data && typeof item.data.color === 'string' ? item.data.color : undefined;
  const icon = <Icon name={KIND_ICONS[kind]} />;
  return (
    <span className="item-look" data-wide={hasCover(kind) || undefined} style={{ '--look': color } as CSSProperties} aria-hidden>
      {!item ? icon : (
        <Careful key={`${item.id} ${item.version}`} instead={icon}>
          {item.kind === 'activity' ? <ActivityCover activity={item.data as Activity} plain />
          : item.kind === 'mission' ? <StoryCover story={item.data as Mission} plain />
          : item.kind === 'sequence' ? <LessonCover lesson={item.data as Sequence} />
          : item.kind === 'reward' ? <PresentPicture reward={item.data as Reward} />
          : <OwnPicture item={item} />}
        </Careful>
      )}
    </span>
  );
}

/** One thing that cannot be drawn, for example because it is older than a part of its cover, must not take the page down. */
class Careful extends Component<{ instead: ReactNode; children: ReactNode }, { isBroken: boolean }> {
  state = { isBroken: false };
  static getDerivedStateFromError = () => ({ isBroken: true });
  render() {
    return this.state.isBroken ? this.props.instead : this.props.children;
  }
}

/** Its own picture, or the first one that it shows. */
function OwnPicture({ item: { kind, data } }: { item: AdminItem }) {
  const library = useLibrary();
  const { coverId, characterId, backgroundId, resourceIds } = data as { coverId?: string | null; characterId?: string | null; backgroundId?: string | null; resourceIds?: string[] };
  const picture = kind === 'resource' ? (data as Resource) : library.resource(coverId ?? characterId ?? backgroundId ?? resourceIds?.[0] ?? '');
  return picture ? <Picture resource={picture} alt="" still /> : <Icon name={KIND_ICONS[kind]} />;
}

/** Its own cover, or the game that it begins with. */
function LessonCover({ lesson: { cover, steps } }: { lesson: Sequence }) {
  const { url } = useFileUrl(cover);
  const first = useLibrary().activity(steps[0]?.activityId ?? '');
  return url ? <Img src={url} alt="" /> : first ? <ActivityCover activity={first} plain /> : <Icon name={KIND_ICONS.sequence} />;
}
