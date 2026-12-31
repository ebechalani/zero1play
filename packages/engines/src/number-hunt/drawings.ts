// The watering can, the snail, a butterfly and the hand that shows how.
import { draw, roundRect } from '@zero1/art';

/** Its spout looks to the left and is ready to pour. */
export const CAN = draw(
  'hunt-can',
  (a) => {
    a.tube('M150 74C196 40 226 78 212 120C206 140 190 152 172 156', 19, 'blue');
    a.solid('M84 128L34 66L20 74C14 78 10 70 15 65L48 40C54 35 61 42 56 48L50 53L104 104Z', 'sky', { shade: 0.08 });
    a.solid('M80 86C80 74 88 68 100 68H154C166 68 174 74 175 86L180 168C181 184 172 192 158 192H98C84 192 75 184 76 168Z', 'sky', { shade: 0.1 });
    a.solid('M77 128C104 138 150 138 178 126L180 152C152 163 104 163 76 154Z', 'yellow', { shade: 0.1 });
    a.solid(roundRect(84, 58, 86, 21, 10.5), 'blue', { shade: 0.12 });
    a.shine(98, 100, 6, 15, 8, 0.8);
    a.dot(127, 145, 8, 8, '#FFFFFF', 0.95);
    for (const [x, y] of [[127, 133], [127, 157], [115, 145], [139, 145]]) a.dot(x, y, 6.5, 6.5, '#FF6B6B');
    a.dot(127, 145, 5.5, 5.5, '#FFF3DC');
  },
  232,
  212,
);

/** Asleep, looking to the left. */
export const SNAIL = draw(
  'hunt-snail',
  (a) => {
    a.dot(122, 176, 100, 12, '#1B7256', 0.28);
    a.solid('M24 116C20 92 54 84 68 104C78 120 74 140 98 144H196C222 146 236 166 226 172C190 182 88 184 60 176C32 168 28 142 24 116Z', { light: '#FFF0D8', base: '#FBCF9A', deep: '#E79F62', shade: '#B0643A' }, { shade: 0.08 });
    a.tube('M42 96C38 78 32 68 24 60', 9, { light: '#FFF0D8', base: '#FBCF9A', deep: '#E79F62', shade: '#B0643A' }, { gloss: false });
    a.tube('M60 92C62 76 66 66 74 58', 9, { light: '#FFF0D8', base: '#FBCF9A', deep: '#E79F62', shade: '#B0643A' }, { gloss: false });
    a.ball(23, 56, 9, 9, 'pink', { gloss: false });
    a.ball(76, 54, 9, 9, 'pink', { gloss: false });
    a.ball(140, 92, 68, 66, 'purple', {
      inside: (b) => {
        b.line('M140 96C140 86 154 84 158 94C164 112 142 124 126 114C104 100 114 66 144 64C178 62 192 98 176 126', '#CDB8FF', 13);
        b.dot(176, 134, 44, 22, '#47249E', 0.22, -24);
      },
    });
    a.eyes(44, 122, 24, 6.5, { closed: true });
    a.cheeks(44, 134, 40, 6, 0.45);
    a.smile(43, 134, 12);
  },
  244,
  192,
);

export const BUTTERFLY = draw(
  'hunt-butterfly',
  (a) => {
    a.solid('M78 66C54 14 10 10 10 46C10 72 40 82 78 76Z', 'yellow', { shade: 0.08 });
    a.solid('M82 66C106 14 150 10 150 46C150 72 120 82 82 76Z', 'yellow', { shade: 0.08 });
    a.solid('M78 76C46 78 28 94 34 112C42 132 72 118 80 86Z', 'coral', { shade: 0.08 });
    a.solid('M82 76C114 78 132 94 126 112C118 132 88 118 80 86Z', 'coral', { shade: 0.08 });
    a.line('M76 48q-4 -16 -16 -20M84 48q4 -16 16 -20', '#1E2A5A', 5);
    a.pill(72, 42, 16, 72, 'purple', { gloss: false });
  },
  160,
  130,
);

export const HAND = draw(
  'hunt-hand',
  (a) => {
    a.solid('M54 22C54 0 86 0 86 22V82C96 74 114 78 116 92C130 86 144 96 142 112C142 150 136 188 96 188C66 188 54 174 42 150L20 112C12 96 32 84 44 98L54 110Z', 'snow', { shade: 0.08 });
    a.line('M91 98v18M116 104v16', '#A9B7E2', 5);
    a.solid(roundRect(48, 178, 86, 26, 13), 'purple', { shade: 0.1 });
    a.shine(65, 28, 4, 11, 6, 0.9);
  },
  160,
  210,
);
