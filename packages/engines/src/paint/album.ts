// What there is to colour in. The drawings themselves are in `pictures/` and come with the stage.
import type { Difficulty, LocalizedText } from '@zero1/core';
import { text } from '../kit/pictures.ts';

interface Entry {
  level: Difficulty;
  name: LocalizedText;
}

const entry = (level: Difficulty, en: string, fr: string, ar: string): Entry => ({ level, name: text(en, fr, ar) });

export const ALBUM = {
  cat: entry(1, 'Cat', 'Chat', 'قِطَّة'),
  fish: entry(1, 'Fish', 'Poisson', 'سَمَكَة'),
  duck: entry(1, 'Duck', 'Canard', 'بَطَّة'),
  snail: entry(1, 'Snail', 'Escargot', 'حَلَزُون'),
  'ice-cream': entry(1, 'Ice cream', 'Glace', 'بُوظَة'),
  flower: entry(1, 'Flower', 'Fleur', 'زَهْرَة'),
  turtle: entry(1, 'Turtle', 'Tortue', 'سُلَحْفَاة'),
  house: entry(2, 'House with a garden', 'Maison avec jardin', 'بَيْتٌ وَحَدِيقَة'),
  boat: entry(2, 'Sailing boat', 'Voilier', 'مَرْكَبٌ شِرَاعِيّ'),
  butterfly: entry(2, 'Butterfly', 'Papillon', 'فَرَاشَة'),
  rocket: entry(2, 'Rocket', 'Fusée', 'صَارُوخ'),
  cake: entry(2, 'Birthday cake', 'Gâteau d’anniversaire', 'كَعْكَةُ عِيدِ الْمِيلَاد'),
  friends: entry(2, 'Zero and One', 'Zéro et One', 'زِيرُو وَوَنْ'),
  owl: entry(2, 'Owl', 'Hibou', 'بُومَة'),
  village: entry(3, 'Village with a mosque and a church', 'Village avec une mosquée et une église', 'قَرْيَةٌ فِيهَا مَسْجِدٌ وَكَنِيسَة'),
  cedar: entry(3, 'Cedar in the mountains', 'Cèdre dans la montagne', 'أَرْزَةٌ فِي الْجَبَل'),
  mandala: entry(3, 'Flower mandala', 'Mandala fleuri', 'مَانْدَالَا الزُّهُور'),
  tile: entry(3, 'Star tile', 'Carreau étoilé', 'بَلَاطَةُ النَّجْمَة'),
  peacock: entry(3, 'Peacock', 'Paon', 'طَاوُوس'),
  reef: entry(3, 'Under the sea', 'Au fond de la mer', 'فِي أَعْمَاقِ الْبَحْر'),
} satisfies Record<string, Entry>;

export type PictureId = keyof typeof ALBUM;
export const PICTURE_IDS = Object.keys(ALBUM) as [PictureId, ...PictureId[]];
