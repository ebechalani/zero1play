import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

// Honey and ice cream taste sweet, but whether they belong with the sweets is open to debate, so they have no food group.
export default group<typeof CORE_IDS['food']>(
  { kind: 'object', category: 'food', tags: ['food', 'eating', 'kitchen'], worlds: ['life-city'] },
  {
    bread: {
      words: ['bread/loaves of bread', 'pain/pains', 'خُبْز/أَرْغِفَةُ خُبْز'],
      attributes: { 'food-group': 'grain', made: 'human-made' },
      tags: ['bakery', 'breakfast', 'loaf', 'wheat'],
      related: ['cheese'],
    },
    cheese: {
      words: ['cheese/pieces of cheese', 'fromage/fromages', 'جُبْنَة/قِطَعُ جُبْن'],
      attributes: { color: 'yellow', 'food-group': 'dairy', taste: 'salty', made: 'human-made' },
      tags: ['breakfast', 'milk product'],
      related: ['milk', 'bread'],
    },
    egg: {
      words: ['egg/eggs', 'œuf/œufs', 'بَيْضَة/بَيْضَات'],
      tags: ['breakfast', 'farm', 'chicken', 'life cycle'],
      worlds: ['life-city', 'number-kingdom'],
      related: ['hen'],
    },
    milk: {
      words: ['milk', 'lait', 'حَلِيب'],
      attributes: { color: 'white', 'food-group': 'dairy' },
      tags: ['drink', 'breakfast', 'farm', 'bottle'],
      related: ['cow', 'cookie'],
    },
    cake: {
      words: ['cake/cakes', 'gâteau/gâteaux', 'قَالَبُ حَلْوَى/قَوَالِبُ حَلْوَى'],
      attributes: { 'food-group': 'sweet', taste: 'sweet', made: 'human-made' },
      tags: ['birthday cake', 'birthday', 'party', 'dessert', 'candle'],
    },
    'ice-cream': {
      words: ['ice cream/ice creams', 'glace/glaces', 'بُوظَة/أَكْوَازُ بُوظَة'],
      attributes: { taste: 'sweet', season: 'summer', made: 'human-made' },
      tags: ['dessert', 'cone', 'cold', 'frozen'],
    },
    honey: {
      words: ['honey', 'miel', 'عَسَل'],
      attributes: { taste: 'sweet' },
      tags: ['breakfast', 'jar', 'farm', 'bees'],
      related: ['bee'],
    },
    cookie: {
      words: ['cookie/cookies', 'biscuit/biscuits', 'بَسْكَوِيتَة/بَسْكَوِيتَات'],
      attributes: { color: 'brown', 'food-group': 'sweet', taste: 'sweet', made: 'human-made' },
      tags: ['biscuit', 'chocolate', 'snack', 'dessert'],
      worlds: ['life-city', 'number-kingdom'],
      related: ['milk'],
    },
  },
);
