import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['toys-music']>(
  { kind: 'object', category: 'toys', attributes: { living: 'non-living', made: 'human-made' } },
  {
    ball: {
      words: ['ball/balls', 'balle/balles', 'كُرَة/كُرَات'],
      attributes: { sharing: 'ok' },
      tags: ['toy', 'play', 'sport', 'beach ball'],
      worlds: ['letter-forest', 'logic-lab', 'digital-heroes'],
    },
    'teddy-bear': {
      words: ['teddy bear/teddy bears', 'ours en peluche/ours en peluche', 'دَبْدُوب/دَبَادِيب'],
      attributes: { color: 'brown', sound: 'quiet' },
      tags: ['toy', 'soft toy', 'cuddly', 'play'],
      worlds: ['logic-lab'],
    },
    kite: {
      words: ['kite/kites', 'cerf-volant/cerfs-volants', 'طَائِرَةٌ وَرَقِيَّة/طَائِرَاتٌ وَرَقِيَّة'],
      attributes: { color: 'green', room: 'outdoors' },
      tags: ['toy', 'wind', 'sky', 'play', 'outdoors'],
      worlds: ['logic-lab'],
    },
    balloon: {
      words: ['balloon/balloons', 'ballon de baudruche/ballons de baudruche', 'بَالُون/بَالُونَات'],
      attributes: { color: 'red' },
      tags: ['toy', 'party', 'birthday', 'air'],
      worlds: ['logic-lab', 'number-kingdom'],
    },
    drum: {
      words: ['drum/drums', 'tambour/tambours', 'طَبْل/طُبُول'],
      category: 'music',
      attributes: { sound: 'loud', sense: 'hear', sharing: 'ok' },
      tags: ['music', 'instrument', 'percussion', 'rhythm'],
      worlds: ['creative-studio', 'logic-lab'],
    },
    guitar: {
      words: ['guitar/guitars', 'guitare/guitares', 'غِيتَار/غِيتَارَات'],
      category: 'music',
      attributes: { sense: 'hear', sharing: 'ok' },
      tags: ['music', 'instrument', 'strings'],
      worlds: ['creative-studio'],
    },
    trumpet: {
      words: ['trumpet/trumpets', 'trompette/trompettes', 'بُوق/أَبْوَاق'],
      category: 'music',
      attributes: { sound: 'loud', sense: 'hear' },
      tags: ['music', 'instrument', 'brass', 'wind instrument'],
      worlds: ['creative-studio'],
    },
    piano: {
      words: ['piano/pianos', 'piano/pianos', 'بِيَانُو/بِيَانُوهَات'],
      category: 'music',
      attributes: { color: 'black', sense: 'hear', sharing: 'ok' },
      tags: ['music', 'instrument', 'keys'],
      worlds: ['creative-studio'],
    },
  },
);
