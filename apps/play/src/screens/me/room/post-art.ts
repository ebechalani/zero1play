import { draw } from '@zero1/art';

/** A wooden One with a coral Zero on top. Two of them show where the room ends while somebody furnishes it. */
export const postSvg = draw(
  'room-post',
  (a) => {
    a.pill(9, 30, 38, 890, 'wood', { shade: 0.12 });
    a.ball(28, 30, 27, 27, 'coral');
  },
  56,
  900,
);
