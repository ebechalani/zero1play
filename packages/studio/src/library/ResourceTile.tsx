import { memo, type PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';

export interface ResourceTileProps {
  resource: Resource;
  /** Its number among the chosen ones, from 1. Null when it is not chosen. */
  place: number | null;
  /** Only one can be chosen: a tick says more than a number. */
  single?: boolean;
  favorite?: boolean;
  disabled?: boolean;
  onChoose(resource: Resource): void;
  /** Somebody points at it or reaches it with the keyboard. */
  onLook?(resource: Resource): void;
  onPointerDown?(event: PointerEvent<HTMLElement>, resource: Resource): void;
}

/** One picture of the library. Backgrounds are wide, everything else is square. */
export const ResourceTile = memo(function ResourceTile({ resource, place, single = false, favorite = false, disabled, onChoose, onLook, onPointerDown }: ResourceTileProps) {
  const { t, n } = useLocale();
  const scene = resource.kind === 'background';
  return (
    <li className="lib-tile" data-scene={scene || undefined}>
      <button
        type="button"
        aria-pressed={place !== null}
        disabled={disabled}
        onClick={() => onChoose(resource)}
        onPointerEnter={() => onLook?.(resource)}
        onFocus={() => onLook?.(resource)}
        onPointerDown={(event) => onPointerDown?.(event, resource)}
      >
        <span className="lib-tile-picture">
          {resource.kind === 'sound' ? <Icon name="waveform" /> : <Picture resource={resource} still alt="" />}
        </span>
        <span className="lib-tile-name">{t(resource.name)}</span>
        {favorite && <Icon name="heart" className="lib-tile-heart" />}
        {place !== null && (
          <span className="lib-tile-place" aria-hidden>
            {single ? <Icon name="check" /> : n(place)}
          </span>
        )}
      </button>
    </li>
  );
});
