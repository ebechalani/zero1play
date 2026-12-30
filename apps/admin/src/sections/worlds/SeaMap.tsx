import type { CSSProperties } from 'react';
import type { AdminItem } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { BRIDGES, ISLANDS, MAP_HEIGHT, mapWidth, placeOf, ROUTES, type Box } from '@zero1/player/world/map.ts';
import { editorPath } from '../../app/nav.ts';
import { CLASSROOM, isOnMap } from './games.ts';

interface SeaMapProps {
  /** In their order. */
  worlds: readonly AdminItem<'world'>[];
  /** How many games children find there. */
  countOf(worldId: string): number;
  /** The one that somebody points at in the list. */
  lit: string | null;
}

/** The map of the app in small, with the islands that children see and their numbers in the order. */
export function SeaMap({ worlds, countOf, lit }: SeaMapProps) {
  const { t, n } = useLocale();
  const seen = worlds.filter(isOnMap);
  const added = seen.filter(({ id }) => !ISLANDS[id]).map(({ id }) => id);
  const width = mapWidth(added.length);
  const at = ([left, top, size]: Box) => ({ left: `${(left / width) * 100}%`, top: `${(top / MAP_HEIGHT) * 100}%`, width: `${(size / width) * 100}%` }) as CSSProperties;
  return (
    // The list says the same in words, so this is only for the eyes.
    <div className="sea" aria-hidden style={{ aspectRatio: `${width} / ${MAP_HEIGHT}` }}>
      <svg viewBox={`0 0 ${width} ${MAP_HEIGHT}`} aria-hidden>
        {ROUTES.map((route) => (
          <path key={route} className="sea-route" d={route} />
        ))}
        {BRIDGES.map(([x0, y0, x1, y1]) => (
          <path key={x0} className="sea-bridge" d={`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - 34} ${x1} ${y1}`} />
        ))}
      </svg>
      {worlds
        .filter((world) => ISLANDS[world.id] && !isOnMap(world))
        .map(({ id }) => (
          <span key={id} className="sea-gone" style={at(ISLANDS[id])} />
        ))}
      {seen.map((world) => (
        <a key={world.id} className="sea-island" tabIndex={-1} href={`#${editorPath('world', world.id)}`} title={t(world.data.name)} style={at(placeOf(world.id, added.indexOf(world.id)))} data-lit={lit === world.id || undefined}>
          <WorldPicture world={world.data} isAsleep={countOf(world.id) === 0 && world.id !== CLASSROOM} />
          <span className="sea-number">{n(worlds.indexOf(world) + 1)}</span>
        </a>
      ))}
    </div>
  );
}
