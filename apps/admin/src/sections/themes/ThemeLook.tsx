import type { CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import type { Theme } from '@zero1/core';
import { CharacterView, Picture, Tile, useLibrary } from '@zero1/engine-sdk';
import { backFor } from '@zero1/engines/memory/backs.ts';
import '@zero1/engines/memory/memory.css';
import { useStudio } from '@zero1/studio';
import './themes.css';

/** The back of a memory card, as it lies on the table: the main colour and the pattern of a theme. */
export function CardBack({ theme, size }: { theme: Pick<Theme, 'palette' | 'pattern'>; size: number }) {
  const { paint, wallpaper } = backFor(theme as Theme, 0);
  return (
    <Tile paint={paint} size={size} className="card-back">
      <span className="mem-back" style={{ backgroundImage: wallpaper, '--s': `${size}px` } as CSSProperties}>
        <span className="mem-sign">
          <i />
          <i />
        </span>
      </span>
    </Tile>
  );
}

/** A theme as a little scene: its place, who is there, its things and its cards. */
export function ThemeLook({ theme }: { theme: Theme }) {
  const library = useLibrary();
  const { companion = 'zero' } = useStudio();
  const place = library.resource(theme.backgroundId);
  return (
    <span className="theme-look" aria-hidden>
      {place ? <Picture resource={place} still alt="" className="theme-place" /> : <Icon name="background" />}
      <CharacterView id={theme.characterId ?? companion} expression="happy" still className="theme-friend" />
      <span className="theme-things">
        {theme.objectIds.slice(0, 3).map((id) => (
          <Picture key={id} resource={library.resource(id)} still alt="" />
        ))}
      </span>
      <CardBack theme={theme} size={48} />
    </span>
  );
}
