import { draw, star } from '@zero1/art';

/** The golden seal on the stamp of a world whose certificate is won. */
export const sealSvg = draw('passport-seal', (a) => {
  a.solid('M150 300L96 500L176 462L226 506L256 330Z', 'coral');
  a.solid('M362 300L416 500L336 462L286 506L256 330Z', 'coral');
  a.solid(star(256, 214, 210, 180, 14, -90), 'yellow', { shade: 0.05 });
  a.ring(256, 214, 138, 138, 24, 'orange');
  a.solid(star(256, 220, 92, 46), 'cream', { shade: 0.05 });
});
