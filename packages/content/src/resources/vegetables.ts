import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

// Tomato and corn have no food group: botanists and cooks do not agree on where they belong.
export default group<typeof CORE_IDS['vegetables']>(
  {
    kind: 'object',
    category: 'vegetables',
    tags: ['vegetable', 'food', 'healthy food', 'garden'],
    attributes: { made: 'natural' },
    worlds: ['life-city', 'number-kingdom'],
  },
  {
    carrot: {
      words: ['carrot/carrots', 'carotte/carottes', 'جَزَرَة/جَزَرَات'],
      attributes: { color: 'orange', 'food-group': 'vegetable' },
      tags: ['root'],
      related: ['rabbit'],
    },
    tomato: {
      words: ['tomato/tomatoes', 'tomate/tomates', 'بَنَدُورَة/حَبَّاتُ بَنَدُورَة'],
      attributes: { color: 'red' },
      tags: ['tomato', 'salad', 'ketchup'],
    },
    corn: {
      words: ['corn/corn cobs', 'maïs/épis de maïs', 'ذُرَة/عَرَانِيسُ ذُرَة'],
      attributes: { color: 'yellow' },
      tags: ['maize', 'popcorn', 'field'],
    },
    broccoli: {
      words: ['broccoli/heads of broccoli', 'brocoli/brocolis', 'بُرُوكُلِي/رُؤُوسُ بُرُوكُلِي'],
      attributes: { color: 'green', 'food-group': 'vegetable' },
      tags: ['cabbage'],
    },
    eggplant: {
      words: ['eggplant/eggplants', 'aubergine/aubergines', 'بَاذِنْجَانَة/بَاذِنْجَانَات'],
      attributes: { color: 'purple', 'food-group': 'vegetable' },
      tags: ['aubergine'],
    },
    pepper: {
      words: ['pepper/peppers', 'poivron/poivrons', 'فُلَيْفِلَة/فُلَيْفِلَات'],
      attributes: { color: 'green', 'food-group': 'vegetable' },
      tags: ['capsicum', 'salad'],
    },
  },
);
