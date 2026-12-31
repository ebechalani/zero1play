import type { AlbumPicture } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { PictureFrame } from '@zero1/player';
import { pictureFile } from '@zero1/runtime';
import { toneOf } from './album.ts';

/** A picture of the album in its frame. */
export function Framed({ picture, alt, className }: { picture: AlbumPicture; alt?: string; className?: string }) {
  const { url } = useFileUrl(pictureFile(picture));
  return <PictureFrame src={url} width={picture.width} height={picture.height} tone={toneOf(picture)} alt={alt} className={className} />;
}
