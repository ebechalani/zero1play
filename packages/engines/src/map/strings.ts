import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('map', {
  where: { en: 'Where is {name}?', fr: 'Où est {name} ?', ar: 'أَيْنَ {name}؟' },
  whereMany: { en: 'Where are {name}?', fr: 'Où sont {name} ?', ar: 'أَيْنَ {name}؟' },
  isHere: { en: 'Here is {name}.', fr: 'Voici {name}.', ar: 'هُنَا {name}.' },
  thatIs: { en: 'That is {name}.', fr: 'Ça, c’est {name}.', ar: 'هٰذَا الْمَكَانُ اسْمُهُ {name}.' },
  allShown: { en: 'Here they all are!', fr: 'Les voilà tous à leur place !', ar: 'هَا هِيَ كُلُّهَا فِي مَكَانِهَا!' },
  allFound: { en: 'Everything is found!', fr: 'Tout est trouvé !', ar: 'وَجَدْنَا كُلَّ شَيْء!' },
  /** "Camel: here is the desert!" */
  livesHere: { en: '{animal}: here is {name}!', fr: '{animal} : voici {name} !', ar: '{animal}: هُنَا {name}!' },
  whichCountry: { en: 'In which country do they stand?', fr: 'Dans quel pays se trouvent-ils ?', ar: 'فِي أَيِّ بَلَدٍ نَجِدُهَا؟' },
  again: { en: 'Hear it again', fr: 'Réécouter', ar: 'لِنَسْمَعْ مَرَّةً أُخْرَى' },
  paperNames: { en: 'Write the names on the lines.', fr: 'Écris les noms sur les lignes.', ar: 'نَكْتُبُ الْأَسْمَاءَ عَلَى السُّطُور.' },
  paperCapitals: { en: 'Write each governorate and its capital.', fr: 'Écris chaque gouvernorat et son chef-lieu.', ar: 'نَكْتُبُ اسْمَ كُلِّ مُحَافَظَةٍ وَمَرْكَزِهَا.' },
  paperAnimals: { en: 'Where do they live? Write the number of the place beside every animal.', fr: 'Où vivent-ils ? Écris le numéro du lieu à côté de chaque animal.', ar: 'أَيْنَ تَعِيش؟ نَكْتُبُ رَقْمَ الْمَكَانِ بِجَانِبِ كُلِّ حَيَوَان.' },
  paperWonders: { en: 'In which country? Write its number.', fr: 'Dans quel pays ? Écris son numéro.', ar: 'فِي أَيِّ بَلَد؟ نَكْتُبُ رَقْمَه.' },
  words: { en: 'These names are looking for their place:', fr: 'Ces noms cherchent leur place :', ar: 'هٰذِهِ الْأَسْمَاءُ تَبْحَثُ عَنْ مَكَانِهَا:' },
});
