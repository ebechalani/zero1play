import { draw, ellipse, scenery } from '@zero1/art';

/** What one sees through the window in the evening. It lies on the glass and covers the day: the moon stands where the sun was. */
export const nightSvg = draw(
  'room-night',
  (a) => {
    a.clip(ellipse(136, 136, 136, 136), () => {
      a.flat('M0 0H272V272H0Z', a.linear([[0, '#1E2A6E'], [0.5, '#4B45A6'], [0.8, '#B77BC9']]));
      scenery.sparkles(a, [[126, 40, 6], [204, 58, 5], [232, 118, 4], [160, 92, 3], [98, 24, 3], [182, 22, 3], [250, 86, 3], [118, 128, 4], [30, 132, 3], [176, 136, 3], [214, 150, 3]]);
      a.dot(58, 80, 66, 66, a.radial([[0, '#FFF3C4', 0.55], [1, '#FFE08A', 0]]));
      a.ball(58, 80, 30, 30, { light: '#FFFBEA', base: '#FFE9A8', deep: '#F0BC62', shade: '#C98A3E' }, { gloss: false });
      a.dot(48, 72, 6, 5, '#F3CF86', 0.7).dot(70, 86, 8, 7, '#F3CF86', 0.6).dot(56, 98, 4, 3, '#F3CF86', 0.6);
      scenery.ground(a, [[-20, 184], [70, 156], [160, 182], [250, 160], [300, 172]], 300, { light: '#8E8BE6', base: '#6462C4', deep: '#4A48A4', shade: '#34327C' });
      // Somebody else is still awake.
      a.group('translate(-58 4)', () => {
        a.dot(196, 178, 40, 34, a.radial([[0, '#FFD980', 0.6], [1, '#FFD980', 0]]));
        a.solid('M176 166H216V206H176Z', { light: '#8C8FE0', base: '#6A6DC8', deep: '#5052A6', shade: '#383B80' });
        a.solid('M168 168L196 144L224 168Z', { light: '#E98AAE', base: '#C2608F', deep: '#9A4478', shade: '#6E2D5E' });
        a.dot(196, 182, 8, 8, '#FFE9A0');
      });
      scenery.ground(a, [[-20, 214], [76, 200], [176, 222], [300, 198]], 300, { light: '#6F7BD6', base: '#4751A8', deep: '#353C8A', shade: '#262A66' });
      scenery.roundTree(a, 224, 236, 0.62, { haze: ['#3A3C98', 0.6] });
      scenery.roundTree(a, 42, 230, 0.46, { haze: ['#3A3C98', 0.6], ground: false });
      a.flat('M8 170L126 -4H170L28 208Z', '#FFFFFF', 0.1);
      a.flat('M44 240L202 8H220L58 252Z', '#FFFFFF', 0.08);
    });
  },
  272,
  272,
);
