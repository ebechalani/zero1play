import type { CSSProperties } from 'react';
import { Icon, Img, Island, ISLAND_IDS, type IslandId } from '@zero1/art';
import type { World, WorldSummary } from '@zero1/core';
import { useFileUrl } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { dateText } from '../../../parts/dates.ts';
import { S } from './strings.ts';
import { useTimeText } from './useTimeText.ts';

/** How far a child is in every world: a table, with a bar in each row. */
export function Worlds({ worlds, known }: { worlds: WorldSummary[]; known: World[] }) {
  const { t, n, lang } = useLocale();
  const timeText = useTimeText();
  return (
    <table className="report-worlds">
      <thead>
        <tr>
          <th scope="col">{t(S.world)}</th>
          <th scope="col">{t(S.games)}</th>
          <th scope="col">{t(S.stars)}</th>
          <th scope="col" className="report-extra">
            {t(S.time)}
          </th>
          <th scope="col" className="report-extra">
            {t(S.lastPlayed)}
          </th>
        </tr>
      </thead>
      <tbody>
        {worlds.map(({ worldId, activities, completed, stars, maxStars, timeMs, lastPlayedAt }) => {
          const world = known.find(({ id }) => id === worldId);
          return (
            <tr key={worldId ?? ''} data-quiet={lastPlayedAt === null || undefined}>
              <th scope="row">
                <span>
                  {world ? <WorldPicture world={world} /> : <Icon name="play" />}
                  {world ? t(world.name) : t(S.other)}
                </span>
              </th>
              <td>
                <span className="report-meter" aria-hidden style={{ '--share': activities > 0 ? completed / activities : 0 } as CSSProperties} />
                {t(S.of, { done: n(completed), count: n(activities) })}
              </td>
              <td>{t(S.of, { done: n(stars), count: n(maxStars) })}</td>
              <td className="report-extra">{timeMs > 0 ? timeText(timeMs) : ''}</td>
              <td className="report-extra">{lastPlayedAt ? dateText(lastPlayedAt, lang) : t(S.never)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const isBuiltIn = (id: string): id is IslandId => (ISLAND_IDS as string[]).includes(id);

function WorldPicture({ world }: { world: World }) {
  const { url } = useFileUrl(world.image);
  if (isBuiltIn(world.id)) return <Island id={world.id} />;
  return url ? <Img src={url} alt="" /> : null;
}
