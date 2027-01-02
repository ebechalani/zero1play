import type { ReactNode } from 'react';
import { Avatar, Icon } from '@zero1/art';
import { starCount } from '@zero1/core';
import { definePlural, useLocale } from '@zero1/i18n';
import { useActiveProfile, useProgress } from '@zero1/runtime';
import { cx, Plate, RoundButton, type PlateProps } from '@zero1/ui';
import { useGo } from '../app/navigation.ts';
import { paths } from '../app/paths.ts';
import { K as APP } from '../app/strings.ts';
import './screen-head.css';

const MY_WORLD = definePlural('app.head.myWorld', {
  en: { one: 'My world, {count} star', other: 'My world, {count} stars' },
  fr: { one: 'Mon monde, {count} étoile', other: 'Mon monde, {count} étoiles' },
  ar: { zero: 'عَالَمِي', one: 'عَالَمِي، نَجْمَةٌ وَاحِدَة', two: 'عَالَمِي، نَجْمَتَان', few: 'عَالَمِي، {count} نُجُوم', many: 'عَالَمِي، {count} نَجْمَة', other: 'عَالَمِي، {count} نَجْمَة' },
});

export interface ScreenHeadProps {
  onBack(origin: Element): void;
  /** Goes to the home screen, not only one step back. */
  home?: boolean;
  /** One more button, beside the way back. */
  beside?: ReactNode;
  title?: string;
  color?: PlateProps['color'];
  /** Buttons at the end. By default, the child's own portrait with their stars. */
  children?: ReactNode;
  className?: string;
}

/** The upper edge of a children's screen: the way back, a sign with the title, and the child. */
export function ScreenHead({ onBack, home = false, beside, title, color = 'yellow', children = <PlayerBadge />, className }: ScreenHeadProps) {
  const { t } = useLocale();
  const back = <RoundButton icon={home ? 'home' : 'back'} label={t(home ? APP.goHome : APP.back)} color="white" onClick={(event) => onBack(event.currentTarget)} />;
  return (
    <header className={cx('screen-head', className)}>
      {beside ? (
        <div className="screen-head-start">
          {back}
          {beside}
        </div>
      ) : (
        back
      )}
      {title ? (
        <Plate level={1} size="lg" color={color}>
          {title}
        </Plate>
      ) : (
        <span />
      )}
      <div className="screen-head-end">{children}</div>
    </header>
  );
}

/** The child's portrait and stars. Opens their own world. */
export function PlayerBadge() {
  const { tn, n } = useLocale();
  const go = useGo();
  const player = useActiveProfile();
  const stars = useProgress((state) => starCount(state.attempts));
  if (!player) return null;
  return (
    <button type="button" className="player-badge" aria-label={tn(MY_WORLD, stars)} onClick={(event) => void go(paths.me, { origin: event })}>
      <span className="player-badge-stars">
        <Icon name="star" />
        {n(stars)}
      </span>
      <Avatar {...player.avatar} className="player-badge-face" />
    </button>
  );
}
