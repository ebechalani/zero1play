import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['care']>(
  { kind: 'object', category: 'daily-life', attributes: { living: 'non-living', made: 'human-made' }, worlds: ['life-city'] },
  {
    toothbrush: {
      words: ['toothbrush/toothbrushes', 'brosse à dents/brosses à dents', 'فُرْشَاةُ أَسْنَان/فُرَشُ أَسْنَان'],
      attributes: { room: 'bathroom' },
      tags: ['hygiene', 'teeth', 'clean', 'bathroom', 'healthy habits'],
      related: ['toothpaste'],
    },
    toothpaste: {
      words: ['toothpaste', 'dentifrice', 'مَعْجُونُ أَسْنَان'],
      attributes: { room: 'bathroom' },
      tags: ['hygiene', 'teeth', 'clean', 'bathroom', 'healthy habits'],
      related: ['toothbrush'],
    },
    soap: {
      words: ['soap/bars of soap', 'savon/savons', 'صَابُون/قِطَعُ صَابُون'],
      attributes: { color: 'pink', room: 'bathroom' },
      tags: ['hygiene', 'wash', 'hands', 'clean', 'bathroom', 'healthy habits'],
      related: ['towel'],
    },
    towel: {
      words: ['towel/towels', 'serviette/serviettes', 'مِنْشَفَة/مَنَاشِف'],
      attributes: { color: 'blue', room: 'bathroom' },
      tags: ['hygiene', 'dry', 'bathroom', 'healthy habits'],
      related: ['soap'],
    },
    bandage: {
      words: ['bandage/bandages', 'pansement/pansements', 'ضِمَادَة/ضِمَادَات'],
      tags: ['sticking plaster', 'band-aid', 'first aid', 'health', 'doctor', 'wound'],
      related: ['ambulance'],
      alt: text('sticking plaster', 'pansement', 'ضِمَادَةٌ لَاصِقَة'),
    },
    helmet: {
      words: ['helmet/helmets', 'casque de vélo/casques de vélo', 'خُوذَة/خُوَذ'],
      attributes: { color: 'green' },
      tags: ['road safety', 'bicycle', 'protection', 'head'],
      related: ['bicycle'],
      alt: text('bicycle helmet', 'casque de vélo', 'خُوذَةُ دَرَّاجَة'),
    },
    'traffic-light': {
      words: ['traffic light/traffic lights', 'feu tricolore/feux tricolores', 'إِشَارَةٌ ضَوْئِيَّة/إِشَارَاتٌ ضَوْئِيَّة'],
      attributes: { room: 'outdoors', power: 'electric', sense: 'see' },
      tags: ['road safety', 'road', 'red', 'green', 'crossing'],
    },
    'stop-sign': {
      words: ['stop sign/stop signs', 'panneau stop/panneaux stop', 'إِشَارَةُ قِفْ/إِشَارَاتُ قِفْ'],
      attributes: { color: 'red', room: 'outdoors' },
      tags: ['road safety', 'road', 'traffic sign'],
    },
    coin: {
      words: ['coin/coins', 'pièce de monnaie/pièces de monnaie', 'قِطْعَةٌ نَقْدِيَّة/قِطَعٌ نَقْدِيَّة'],
      tags: ['money', 'pay', 'shop', 'buy'],
      worlds: ['life-city', 'number-kingdom'],
      related: ['wallet'],
    },
    wallet: {
      words: ['wallet/wallets', 'portefeuille/portefeuilles', 'مِحْفَظَة/مَحَافِظ'],
      attributes: { color: 'brown' },
      tags: ['money', 'pay', 'shop'],
      related: ['coin'],
    },
    'water-bottle': {
      words: ['water bottle/water bottles', 'gourde/gourdes', 'قِنِّينَةُ مَاء/قَنَانِي مَاء'],
      tags: ['drinking bottle', 'drink', 'water', 'healthy habits', 'sport'],
      worlds: ['life-city', 'discovery-world'],
    },
  },
);
