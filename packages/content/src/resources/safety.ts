import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['safety']>(
  { kind: 'object', category: 'online-safety', tags: ['online safety', 'internet', 'digital'], attributes: { living: 'non-living', made: 'human-made' }, ages: [4, 12], worlds: ['digital-heroes'] },
  {
    shield: {
      words: ['shield/shields', 'bouclier/boucliers', 'دِرْع/دُرُوع'],
      tags: ['protection', 'knight', 'security', 'antivirus'],
      difficulty: 2,
    },
    padlock: {
      words: ['padlock/padlocks', 'cadenas/cadenas', 'قُفْل/أَقْفَال'],
      tags: ['lock', 'locked', 'security', 'secret'],
      worlds: ['digital-heroes', 'life-city'],
      related: ['key'],
    },
    password: {
      words: ['password/passwords', 'mot de passe/mots de passe', 'كَلِمَةُ سِرّ/كَلِمَاتُ سِرّ'],
      attributes: { sharing: 'private' },
      tags: ['secret', 'login', 'security', 'code'],
      ages: [5, 12],
      difficulty: 2,
    },
    envelope: {
      words: ['envelope/envelopes', 'enveloppe/enveloppes', 'ظَرْف/ظُرُوف'],
      tags: ['letter', 'mail', 'email', 'message', 'post'],
    },
    wifi: {
      kind: 'symbol',
      words: ['Wi-Fi', 'Wi-Fi', 'وَايْ فَايْ'],
      attributes: { color: 'blue' },
      tags: ['wireless', 'network', 'connection', 'signal'],
      ages: [5, 12],
      difficulty: 2,
      alt: text('Wi-Fi symbol', 'symbole du Wi-Fi', 'رَمْزُ الْوَايْ فَايْ'),
    },
    'warning-sign': {
      kind: 'symbol',
      words: ['warning sign/warning signs', 'panneau de danger/panneaux de danger', 'إِشَارَةُ تَحْذِير/إِشَارَاتُ تَحْذِير'],
      attributes: { color: 'yellow' },
      tags: ['danger', 'attention', 'careful', 'alert'],
      difficulty: 2,
    },
    'id-card': {
      words: ['ID card/ID cards', "carte d'identité/cartes d'identité", 'بِطَاقَةُ هُوِيَّة/بِطَاقَاتُ هُوِيَّة'],
      attributes: { sharing: 'private' },
      tags: ['identity', 'name', 'address', 'personal information'],
      ages: [5, 12],
      difficulty: 2,
    },
  },
);
