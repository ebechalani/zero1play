import { useMemo } from 'react';
import { Avatar, draw, Drawing, rampOf } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { cx } from '@zero1/ui';
import './figure.css';

const feetSvg = (color: string) =>
  draw(
    `figure-feet-${color}`,
    (a) => {
      a.shadow(150, 78, 138, 17, 0.3);
      a.ball(96, 56, 48, 28, rampOf(color));
      a.ball(204, 56, 48, 28, rampOf(color));
    },
    300,
    100,
  );
const handSvg = (color: string) => draw(`figure-hand-${color}`, (a) => void a.ball(50, 50, 40, 35, rampOf(color)), 100, 100);

/** The child from head to toe: the round portrait, with feet and floating hands like those of Zero and One. */
export function Figure({ avatar, className }: { avatar: Profile['avatar']; className?: string }) {
  const [feet, hand] = useMemo(() => [feetSvg(avatar.color), handSvg(avatar.color)], [avatar.color]);
  return (
    <span className={cx('figure', className)}>
      <Drawing svg={feet} className="figure-feet" />
      <Drawing svg={hand} className="figure-hand" />
      <Drawing svg={hand} className="figure-hand" />
      <Avatar {...avatar} className="figure-face" />
    </span>
  );
}
