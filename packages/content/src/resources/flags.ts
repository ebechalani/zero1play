import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['flags']>(
  { kind: 'flag', category: 'flags', tags: ['flag', 'country', 'world', 'geography'], ages: [4, 12], worlds: ['discovery-world'] },
  {
    'flag-lebanon': {
      words: ['Lebanon', 'Liban', 'لُبْنَان'],
      alt: text('flag of Lebanon', 'drapeau du Liban', 'عَلَمُ لُبْنَان'),
      tags: ['Asia', 'Middle East', 'Arab countries', 'Beirut', 'cedar'],
      related: ['cedar'],
    },
    'flag-france': {
      words: ['France', 'France', 'فَرَنْسَا'],
      alt: text('flag of France', 'drapeau de la France', 'عَلَمُ فَرَنْسَا'),
      tags: ['Europe', 'Paris'],
      related: ['eiffel-tower'],
    },
    'flag-uk': {
      words: ['United Kingdom', 'Royaume-Uni', 'بَرِيطَانِيَا'],
      alt: text('flag of the United Kingdom', 'drapeau du Royaume-Uni', 'عَلَمُ بَرِيطَانِيَا'),
      tags: ['Europe', 'London', 'Britain', 'England'],
    },
    'flag-usa': {
      words: ['United States', 'États-Unis', 'الْوِلَايَاتُ الْمُتَّحِدَة'],
      alt: text('flag of the United States', 'drapeau des États-Unis', 'عَلَمُ الْوِلَايَاتِ الْمُتَّحِدَة'),
      tags: ['North America', 'USA', 'Washington'],
    },
    'flag-canada': {
      words: ['Canada', 'Canada', 'كَنَدَا'],
      alt: text('flag of Canada', 'drapeau du Canada', 'عَلَمُ كَنَدَا'),
      tags: ['North America', 'Ottawa', 'maple'],
    },
    'flag-italy': {
      words: ['Italy', 'Italie', 'إِيطَالِيَا'],
      alt: text('flag of Italy', "drapeau de l'Italie", 'عَلَمُ إِيطَالِيَا'),
      tags: ['Europe', 'Rome'],
    },
    'flag-germany': {
      words: ['Germany', 'Allemagne', 'أَلْمَانِيَا'],
      alt: text('flag of Germany', "drapeau de l'Allemagne", 'عَلَمُ أَلْمَانِيَا'),
      tags: ['Europe', 'Berlin'],
    },
    'flag-spain': {
      words: ['Spain', 'Espagne', 'إِسْبَانِيَا'],
      alt: text('flag of Spain', "drapeau de l'Espagne", 'عَلَمُ إِسْبَانِيَا'),
      tags: ['Europe', 'Madrid'],
    },
    'flag-japan': {
      words: ['Japan', 'Japon', 'الْيَابَان'],
      alt: text('flag of Japan', 'drapeau du Japon', 'عَلَمُ الْيَابَان'),
      tags: ['Asia', 'Tokyo'],
    },
    'flag-brazil': {
      words: ['Brazil', 'Brésil', 'الْبَرَازِيل'],
      alt: text('flag of Brazil', 'drapeau du Brésil', 'عَلَمُ الْبَرَازِيل'),
      tags: ['South America', 'Brasilia'],
    },
    'flag-egypt': {
      words: ['Egypt', 'Égypte', 'مِصْر'],
      alt: text('flag of Egypt', "drapeau de l'Égypte", 'عَلَمُ مِصْر'),
      tags: ['Africa', 'Middle East', 'Arab countries', 'Cairo'],
      related: ['pyramid'],
    },
    'flag-uae': {
      words: ['United Arab Emirates', 'Émirats arabes unis', 'الْإِمَارَات'],
      alt: text('flag of the United Arab Emirates', 'drapeau des Émirats arabes unis', 'عَلَمُ الْإِمَارَاتِ الْعَرَبِيَّةِ الْمُتَّحِدَة'),
      tags: ['Asia', 'Middle East', 'Arab countries', 'Abu Dhabi', 'Dubai'],
    },
    'flag-jordan': {
      words: ['Jordan', 'Jordanie', 'الْأُرْدُنّ'],
      alt: text('flag of Jordan', 'drapeau de la Jordanie', 'عَلَمُ الْأُرْدُنّ'),
      tags: ['Asia', 'Middle East', 'Arab countries', 'Amman'],
    },
    'flag-switzerland': {
      words: ['Switzerland', 'Suisse', 'سُوِيسْرَا'],
      alt: text('flag of Switzerland', 'drapeau de la Suisse', 'عَلَمُ سُوِيسْرَا'),
      tags: ['Europe', 'Bern'],
    },
  },
);
