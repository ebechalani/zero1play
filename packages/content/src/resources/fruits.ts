import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['fruits']>(
  {
    kind: 'object',
    category: 'fruits',
    tags: ['fruit', 'food', 'healthy food', 'snack'],
    attributes: { 'food-group': 'fruit', made: 'natural' },
    worlds: ['life-city', 'number-kingdom', 'letter-forest'],
  },
  {
    apple: {
      words: ['apple/apples', 'pomme/pommes', 'تُفَّاحَة/تُفَّاحَات'],
      attributes: { color: 'red', taste: 'sweet' },
      tags: ['orchard', 'autumn'],
    },
    banana: {
      words: ['banana/bananas', 'banane/bananes', 'مَوْزَة/مَوْزَات'],
      attributes: { color: 'yellow', taste: 'sweet' },
      tags: ['tropical', 'peel'],
      related: ['monkey'],
    },
    orange: {
      words: ['orange/oranges', 'orange/oranges', 'بُرْتُقَالَة/بُرْتُقَالَات'],
      attributes: { color: 'orange' },
      tags: ['citrus', 'juice'],
    },
    strawberry: {
      words: ['strawberry/strawberries', 'fraise/fraises', 'فَرَاوِلَة/حَبَّاتُ فَرَاوِلَة'],
      attributes: { color: 'red', taste: 'sweet' },
      tags: ['berry', 'garden'],
    },
    grapes: {
      words: ['grapes/bunches of grapes', 'raisin/grappes de raisin', 'عِنَب/عَنَاقِيدُ عِنَب'],
      attributes: { color: 'purple', taste: 'sweet' },
      tags: ['vine', 'bunch'],
    },
    watermelon: {
      words: ['watermelon/watermelons', 'pastèque/pastèques', 'بِطِّيخَة/بِطِّيخَات'],
      attributes: { taste: 'sweet', season: 'summer' },
      tags: ['melon', 'picnic', 'slice'],
    },
    pear: {
      words: ['pear/pears', 'poire/poires', 'إِجَّاصَة/إِجَّاصَات'],
      attributes: { color: 'green', taste: 'sweet' },
      tags: ['orchard', 'autumn'],
    },
    lemon: {
      words: ['lemon/lemons', 'citron/citrons', 'لَيْمُونَة/لَيْمُونَات'],
      attributes: { color: 'yellow', taste: 'sour' },
      tags: ['citrus', 'juice'],
    },
    cherry: {
      words: ['cherry/cherries', 'cerise/cerises', 'كَرَزَة/كَرَزَات'],
      attributes: { color: 'red', taste: 'sweet' },
      tags: ['orchard'],
    },
    pineapple: {
      words: ['pineapple/pineapples', 'ananas/ananas', 'أَنَانَاس/حَبَّاتُ أَنَانَاس'],
      tags: ['tropical', 'juice'],
    },
  },
);
