import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['home']>(
  { kind: 'object', category: 'home', tags: ['home', 'house'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['life-city'] },
  {
    house: {
      words: ['house/houses', 'maison/maisons', 'بَيْت/بُيُوت'],
      attributes: { sharing: 'private' },
      tags: ['building', 'family', 'address'],
      worlds: ['life-city', 'letter-forest', 'digital-heroes', 'code-planet'],
    },
    bed: {
      words: ['bed/beds', 'lit/lits', 'سَرِير/أَسِرَّة'],
      attributes: { room: 'bedroom' },
      tags: ['furniture', 'sleep', 'bedroom', 'night'],
    },
    chair: {
      words: ['chair/chairs', 'chaise/chaises', 'كُرْسِيّ/كَرَاسِيّ'],
      attributes: { color: 'brown' },
      tags: ['furniture', 'sit', 'seat'],
      worlds: ['life-city', 'science-valley'],
    },
    lamp: {
      words: ['lamp/lamps', 'lampe/lampes', 'مِصْبَاحُ طَاوِلَة/مَصَابِيحُ طَاوِلَة'],
      attributes: { color: 'orange', power: 'electric' },
      tags: ['light', 'furniture', 'electricity'],
      worlds: ['life-city', 'robotics-factory'],
      related: ['light-bulb'],
    },
    clock: {
      words: ['clock/clocks', 'réveil/réveils', 'سَاعَة/سَاعَات'],
      tags: ['alarm clock', 'time', 'hours', 'minutes', 'telling the time'],
      worlds: ['life-city', 'number-kingdom'],
      alt: text('alarm clock', 'réveil', 'سَاعَةٌ مُنَبِّهَة'),
    },
    cup: {
      words: ['cup/cups', 'tasse/tasses', 'فِنْجَان/فَنَاجِين'],
      attributes: { color: 'pink', room: 'kitchen' },
      tags: ['mug', 'drink', 'kitchen', 'breakfast', 'tableware'],
      related: ['spoon'],
    },
    key: {
      words: ['key/keys', 'clé/clés', 'مِفْتَاح/مَفَاتِيح'],
      tags: ['lock', 'door', 'open'],
      worlds: ['life-city', 'digital-heroes'],
      related: ['padlock'],
    },
    umbrella: {
      words: ['umbrella/umbrellas', 'parapluie/parapluies', 'مِظَلَّة/مِظَلَّات'],
      attributes: { color: 'purple' },
      tags: ['rain', 'weather', 'autumn'],
      worlds: ['science-valley', 'life-city'],
      related: ['rain'],
    },
    spoon: {
      words: ['spoon/spoons', 'cuillère/cuillères', 'مِلْعَقَة/مَلَاعِق'],
      attributes: { room: 'kitchen', power: 'manual' },
      tags: ['eat', 'kitchen', 'cutlery'],
      worlds: ['life-city', 'robotics-factory'],
      related: ['cup'],
    },
  },
);
