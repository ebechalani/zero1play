import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['body']>(
  { kind: 'object', category: 'body', tags: ['body', 'human'], worlds: ['science-valley', 'life-city'] },
  {
    eye: {
      words: ['eye/eyes', 'œil/yeux', 'عَيْن/عُيُون'],
      attributes: { sense: 'see' },
      tags: ['face', 'senses'],
    },
    ear: {
      words: ['ear/ears', 'oreille/oreilles', 'أُذُن/آذَان'],
      attributes: { sense: 'hear' },
      tags: ['face', 'senses'],
      related: ['headphones'],
    },
    nose: {
      words: ['nose/noses', 'nez/nez', 'أَنْف/أُنُوف'],
      attributes: { sense: 'smell' },
      tags: ['face', 'senses'],
      related: ['flower'],
    },
    mouth: {
      words: ['mouth/mouths', 'bouche/bouches', 'فَم/أَفْوَاه'],
      attributes: { sense: 'taste' },
      tags: ['face', 'senses', 'teeth', 'lips'],
      related: ['toothbrush'],
    },
    hand: {
      words: ['hand/hands', 'main/mains', 'يَد/أَيْدٍ'],
      attributes: { sense: 'touch' },
      tags: ['senses', 'fingers'],
      related: ['gloves', 'soap'],
    },
    foot: {
      words: ['foot/feet', 'pied/pieds', 'قَدَم/أَقْدَام'],
      tags: ['toes', 'leg', 'walking'],
      related: ['shoe', 'socks'],
    },
  },
);
