import type { CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import type { World, WorldSummary } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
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
                  {world ? <WorldPicture world={world} still /> : <Icon name="play" />}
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
