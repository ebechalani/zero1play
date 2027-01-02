import { Icon } from '@zero1/art';
import { bestStars } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { NewSign } from '@zero1/player';
import { useProgress } from '@zero1/runtime';
import { cx, Stars } from '@zero1/ui';
import { useGo } from '../app/navigation.ts';
import type { Playable } from './activities.ts';
import { CoverOf, wayTo } from './Playable.tsx';
import './activity-cards.css';

export interface ActivityCardsProps {
  /** `isNew` gives one the sign "New". */
  items: readonly (Playable & { isNew: boolean })[];
  /** Where the child comes back to. */
  from: string;
  className?: string;
}

/** Games, lessons and stories a child chooses from freely: a picture, the name, and what was reached there. */
export function ActivityCards({ items, from, className }: ActivityCardsProps) {
  const { t } = useLocale();
  const go = useGo();
  return (
    <ul className={cx('activity-cards', className)}>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" className="activity-card" data-kind={item.kind} onClick={(event) => void go(wayTo(item, from), { origin: event })}>
            <CoverOf what={item} plain={item.kind === 'lesson'} className="activity-card-cover" />
            <span>{t(item.title)}</span>
            <Reached what={item} />
            {item.isNew && <NewSign className="activity-card-new" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The stars of a game, one for the end of a story, and for a lesson how many games it has. */
function Reached({ what }: { what: Playable }) {
  const { n } = useLocale();
  const stars = useProgress(({ attempts, missionsDone }) => (what.kind === 'game' ? (bestStars(attempts).get(what.id) ?? 0) : Number(missionsDone.includes(what.id))));
  if (what.kind === 'lesson') {
    return (
      <span className="activity-card-count">
        <Icon name="lesson" />
        {n(what.activities.length)}
      </span>
    );
  }
  if (stars === 0) return null;
  return what.kind === 'game' ? <Stars value={stars} size="sm" /> : <Icon name="star" className="activity-card-star" />;
}
