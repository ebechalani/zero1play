import { draw } from '@zero1/art';

/** Stands in for a picture that is not on this device: a Zero that takes a nap. The name is shown below it. */
export const PLACEHOLDER = draw(
  'sdk-placeholder',
  (a) => {
    a.ball(256, 176, 236, 160, 'snow');
    a.eyes(256, 176, 150, 26, { closed: true });
    a.cheeks(256, 218, 236, 28, 0.3);
    a.smile(256, 212, 52);
  },
  512,
  352,
);
