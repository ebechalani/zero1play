import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['characters']>(
  { kind: 'character', category: 'characters', tags: ['robot', 'friend', 'mascot', 'companion'] },
  {
    zero: {
      words: ['Zero', 'Zéro', 'زِيرُو'],
      rig: 'zero',
      alt: text('Zero, the small round robot', 'Zéro, le petit robot tout rond', 'زِيرُو، الرُّوبُوتُ الصَّغِيرُ الْمُسْتَدِير'),
      related: ['one'],
    },
    one: {
      words: ['One', 'One', 'وَنْ'],
      rig: 'one',
      alt: text('One, the tall yellow robot', 'One, le grand robot jaune', 'وَنْ، الرُّوبُوتُ الطَّوِيلُ الْأَصْفَر'),
      related: ['zero'],
    },
  },
);
