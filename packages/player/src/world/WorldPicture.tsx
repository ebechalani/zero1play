import { Img, Island, isIsland } from '@zero1/art';
import type { World } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';

export interface WorldPictureProps {
  world: Pick<World, 'id' | 'image'>;
  /** A world without games sleeps in the mist. */
  isAsleep?: boolean;
  /** Nothing moves. Better for small places, and for many worlds at once. */
  still?: boolean;
  /** Set the width here; the height follows. */
  className?: string;
}

/** A world as it lies on the map: its drawn island, or the picture that came with it. It is decoration: put the name of the world next to it or on the button around it. */
export function WorldPicture({ world: { id, image }, isAsleep, still, className }: WorldPictureProps) {
  const { url, missing } = useFileUrl(isIsland(id) ? null : image);
  if (url) return <Img src={url} alt="" className={cx('z1-island', className)} />;
  if (!missing) return <span className={cx('z1-island', className)} />;
  return <Island id={isIsland(id) ? id : 'my-classroom'} locked={isAsleep} still={still} className={className} />;
}
