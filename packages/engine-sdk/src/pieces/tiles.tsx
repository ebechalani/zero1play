import type { Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { Picture } from '../library/Picture.tsx';
import { FitText } from '../shared/FitText.tsx';
import { Tile, type TileProps } from './Tile.tsx';

type Kind = Omit<TileProps, 'children'>;

export interface PictureTileProps extends Kind {
  resource: Resource | undefined;
  /** Shows only the shape. */
  silhouette?: boolean;
  /** Writes the name below the picture. Pass `env.showWords`. */
  showName?: boolean;
  /** The still picture, even when there is an animation. */
  still?: boolean;
}

/** A tile with the picture of a resource. */
export function PictureTile({ resource, silhouette, showName = false, still, className, ...tile }: PictureTileProps) {
  const { t } = useLocale();
  return (
    <Tile className={cx('z1-tile-picture', className)} {...tile}>
      {/* The words below it would otherwise be read twice. */}
      <Picture resource={resource} silhouette={silhouette} still={still} alt={showName ? '' : undefined} />
      {showName && <FitText className="z1-tile-name">{t(resource?.name)}</FitText>}
    </Tile>
  );
}

/** A tile with a word, as big as the room allows. */
export function WordTile({ text, className, ...tile }: Kind & { text: string }) {
  return (
    <Tile className={cx('z1-tile-word', className)} {...tile}>
      <FitText>{text}</FitText>
    </Tile>
  );
}

/** A tile with a number, in the digits that the reader uses. */
export function NumberTile({ value, className, ...tile }: Kind & { value: number }) {
  const { n } = useLocale();
  return (
    <Tile className={cx('z1-tile-number', className)} {...tile}>
      <FitText>{n(value)}</FitText>
    </Tile>
  );
}
