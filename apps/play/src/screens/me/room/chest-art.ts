import { draw, mix, RAMPS, roundRect, star } from '@zero1/art';

/** A mirror on a stand: a Zero that shows whoever looks into it. The face is laid into the hole. */
export const mirrorSvg = draw('shelf-mirror', (a) => {
  a.shadow(256, 486, 150, 20);
  a.pill(150, 452, 212, 40, 'wood');
  a.pill(236, 396, 40, 76, 'wood', { gloss: false });
  a.dot(256, 220, 176, 192, a.linear([[0, '#F4FBFF'], [0.55, '#CDE9FF'], [1, '#9CCBF5']], 60));
  a.ring(256, 220, 206, 222, 48, 'yellow');
  a.ball(256, 14, 20, 18, 'coral');
});
/** Light on the glass, in front of the face. */
export const glassSvg = draw('shelf-glass', (a) => {
  a.clip('M96 220A160 176 0 1 0 416 220A160 176 0 1 0 96 220Z', () => {
    a.flat('M96 190L250 20H310L96 262Z', '#FFFFFF', 0.4);
    a.flat('M96 300L340 30H366L96 334Z', '#FFFFFF', 0.26);
  });
});

/** The learning passport: a small book with a Zero and a One on it. */
export const passportSvg = draw('shelf-passport', (a) => {
  const { purple, yellow } = RAMPS;
  a.shadow(262, 484, 170, 20);
  a.group('rotate(-6 256 260)', () => {
    a.solid(roundRect(116, 44, 316, 432, 40), 'cream', { shade: 0.04 });
    a.line('M424 90V432M414 84V438', mix(RAMPS.cream.deep, '#FFFFFF', 0.2), 4);
    a.solid(roundRect(92, 30, 316, 440, 40), 'purple', {
      shade: 0.05,
      inside: () => a.flat(roundRect(92, 30, 50, 440, 20), purple.deep, 0.55),
    });
    a.ring(276, 206, 84, 92, 30, 'yellow');
    a.pill(263, 158, 26, 96, 'yellow', { gloss: false });
    a.pill(196, 346, 160, 24, { ...yellow, base: yellow.light }, { gloss: false });
    a.pill(222, 390, 108, 20, { ...purple, base: purple.light }, { gloss: false });
    a.shine(170, 80, 34, 12, -20, 0.5);
  });
  a.solid(star(398, 92, 52, 26), 'yellow', { shade: 0.05 });
});
