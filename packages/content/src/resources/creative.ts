import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

// The pots of paint are called like their colour, because that is what children learn from
// them. Only when they are counted does it matter that they are pots.
export default group<typeof CORE_IDS['creative']>(
  { kind: 'object', category: 'art', tags: ['art', 'painting', 'paint'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['creative-studio'] },
  {
    paintbrush: {
      words: ['paintbrush/paintbrushes', 'pinceau/pinceaux', 'فُرْشَاةُ رَسْم/فُرَشُ رَسْم'],
      attributes: { power: 'manual' },
      tags: ['brush', 'tool', 'artist'],
      related: ['palette'],
    },
    palette: {
      words: ['palette/palettes', 'palette/palettes', 'لَوْحَةُ أَلْوَان/لَوْحَاتُ أَلْوَان'],
      attributes: { sharing: 'ok' },
      tags: ['colours', 'artist', 'mixing colours'],
      worlds: ['creative-studio', 'digital-heroes'],
      related: ['paintbrush'],
      alt: text("painter's palette", 'palette de peintre', 'لَوْحَةُ أَلْوَانِ الرَّسَّام'),
    },
    'paint-red': {
      words: ['red/pots of red paint', 'rouge/pots de peinture rouge', 'أَحْمَر/عُلَبُ طِلَاءٍ أَحْمَر'],
      attributes: { color: 'red' },
      tags: ['colour', 'color', 'primary colour'],
      alt: text('pot of red paint', 'pot de peinture rouge', 'عُلْبَةُ طِلَاءٍ أَحْمَر'),
    },
    'paint-blue': {
      words: ['blue/pots of blue paint', 'bleu/pots de peinture bleue', 'أَزْرَق/عُلَبُ طِلَاءٍ أَزْرَق'],
      attributes: { color: 'blue' },
      tags: ['colour', 'color', 'primary colour'],
      alt: text('pot of blue paint', 'pot de peinture bleue', 'عُلْبَةُ طِلَاءٍ أَزْرَق'),
    },
    'paint-yellow': {
      words: ['yellow/pots of yellow paint', 'jaune/pots de peinture jaune', 'أَصْفَر/عُلَبُ طِلَاءٍ أَصْفَر'],
      attributes: { color: 'yellow' },
      tags: ['colour', 'color', 'primary colour'],
      alt: text('pot of yellow paint', 'pot de peinture jaune', 'عُلْبَةُ طِلَاءٍ أَصْفَر'),
    },
    'paint-green': {
      words: ['green/pots of green paint', 'vert/pots de peinture verte', 'أَخْضَر/عُلَبُ طِلَاءٍ أَخْضَر'],
      attributes: { color: 'green' },
      tags: ['colour', 'color', 'mixed colour'],
      alt: text('pot of green paint', 'pot de peinture verte', 'عُلْبَةُ طِلَاءٍ أَخْضَر'),
    },
    'paint-orange': {
      words: ['orange/pots of orange paint', 'orange/pots de peinture orange', 'بُرْتُقَالِيّ/عُلَبُ طِلَاءٍ بُرْتُقَالِيّ'],
      attributes: { color: 'orange' },
      tags: ['colour', 'color', 'mixed colour'],
      alt: text('pot of orange paint', 'pot de peinture orange', 'عُلْبَةُ طِلَاءٍ بُرْتُقَالِيّ'),
    },
    'paint-purple': {
      words: ['purple/pots of purple paint', 'violet/pots de peinture violette', 'بَنَفْسَجِيّ/عُلَبُ طِلَاءٍ بَنَفْسَجِيّ'],
      attributes: { color: 'purple' },
      tags: ['colour', 'color', 'mixed colour', 'violet'],
      alt: text('pot of purple paint', 'pot de peinture violette', 'عُلْبَةُ طِلَاءٍ بَنَفْسَجِيّ'),
    },
  },
);
