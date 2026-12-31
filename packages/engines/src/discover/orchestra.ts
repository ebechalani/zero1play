// What we say about the instruments, and where each of them is at home on the map.
import { defineStrings } from '@zero1/i18n';
import type { InstrumentId } from './pools.ts';

/** Longitude and latitude. */
export const HOMES: Record<InstrumentId, [number, number]> = {
  violin: [11, 45], djembe: [-7, 13], oud: [44, 33], 'pan-flute': [-70, -15], bagpipes: [-4, 57], 'steel-drum': [-61, 10], didgeridoo: [134, -20],
  sitar: [78, 22], taiko: [138, 36], darbuka: [31, 28], mbira: [30, -18], banjo: [-83, 37], guzheng: [109, 33], nay: [54, 32], qanun: [38, 36], balalaika: [50, 58],
};

export const MUSIC_WORDS = defineStrings('discover-music', {
  violin: { en: 'violin', fr: 'violon', ar: 'كَمَان' },
  djembe: { en: 'djembe', fr: 'djembé', ar: 'جِمْبِي' },
  oud: { en: 'oud', fr: 'oud', ar: 'عُود' },
  'pan-flute': { en: 'pan flute', fr: 'flûte de Pan', ar: 'فُلُوتُ بَان' },
  bagpipes: { en: 'bagpipes', fr: 'cornemuse', ar: 'مِزْمَارُ الْقِرْبَة' },
  'steel-drum': { en: 'steel drum', fr: 'steel-drum', ar: 'طَبْلٌ فُولَاذِيّ' },
  didgeridoo: { en: 'didgeridoo', fr: 'didgeridoo', ar: 'دِيدْجِيرِيدُو' },
  sitar: { en: 'sitar', fr: 'sitar', ar: 'سِيتَار' },
  taiko: { en: 'taiko', fr: 'taiko', ar: 'تَايْكُو' },
  darbuka: { en: 'darbuka', fr: 'derbouka', ar: 'دَرْبُكَّة' },
  mbira: { en: 'mbira', fr: 'mbira', ar: 'مِبِيرَا' },
  banjo: { en: 'banjo', fr: 'banjo', ar: 'بَانْجُو' },
  guzheng: { en: 'guzheng', fr: 'guzheng', ar: 'غُوجِنْغ' },
  nay: { en: 'nay', fr: 'nay', ar: 'نَاي' },
  qanun: { en: 'qanun', fr: 'qanoun', ar: 'قَانُون' },
  balalaika: { en: 'balalaika', fr: 'balalaïka', ar: 'بَالَالَايْكَا' },

  violinPlace: { en: 'Italy', fr: 'Italie', ar: 'إِيطَالِيَا' },
  djembePlace: { en: 'Mali', fr: 'Mali', ar: 'مَالِي' },
  oudPlace: { en: 'Arab countries', fr: 'Pays arabes', ar: 'الْبِلَادُ الْعَرَبِيَّة' },
  'pan-flutePlace': { en: 'The Andes', fr: 'Les Andes', ar: 'جِبَالُ الْأَنْدِيز' },
  bagpipesPlace: { en: 'Scotland', fr: 'Écosse', ar: 'اسْكُتْلَنْدَا' },
  'steel-drumPlace': { en: 'Trinidad', fr: 'Trinité', ar: 'تِرِينِيدَاد' },
  didgeridooPlace: { en: 'Australia', fr: 'Australie', ar: 'أُسْتُرَالِيَا' },
  sitarPlace: { en: 'India', fr: 'Inde', ar: 'الْهِنْد' },
  taikoPlace: { en: 'Japan', fr: 'Japon', ar: 'الْيَابَان' },
  darbukaPlace: { en: 'Egypt', fr: 'Égypte', ar: 'مِصْر' },
  mbiraPlace: { en: 'Zimbabwe', fr: 'Zimbabwe', ar: 'زِيمْبَابْوِي' },
  banjoPlace: { en: 'United States', fr: 'États-Unis', ar: 'الْوِلَايَاتُ الْمُتَّحِدَة' },
  guzhengPlace: { en: 'China', fr: 'Chine', ar: 'الصِّين' },
  nayPlace: { en: 'Iran', fr: 'Iran', ar: 'إِيرَان' },
  qanunPlace: { en: 'Syria', fr: 'Syrie', ar: 'سُورِيَا' },
  balalaikaPlace: { en: 'Russia', fr: 'Russie', ar: 'رُوسِيَا' },

  violinFact: { en: 'Its bow is strung with hair from a horse’s tail.', fr: 'Son archet est tendu de crins de cheval.', ar: 'قَوْسُهُ مَشْدُودٌ بِشَعْرِ ذَيْلِ الْحِصَان.' },
  djembeFact: { en: 'It is carved from one piece of a tree trunk, and we play it with bare hands.', fr: 'Il est taillé dans un seul tronc d’arbre, et on le joue à mains nues.', ar: 'يُنْحَتُ مِنْ جِذْعِ شَجَرَةٍ وَاحِدٍ، وَنَعْزِفُ عَلَيْهِ بِأَيْدِينَا.' },
  oudFact: { en: 'Its name means wood. The lute got its name from the oud.', fr: 'Son nom veut dire « bois ». Le luth lui doit son nom.', ar: 'اسْمُهُ مِنَ الْخَشَبِ الَّذِي يُصْنَعُ مِنْهُ، وَآلَةُ اللُّوتِ أَخَذَتِ اسْمَهَا مِنْهُ.' },
  'pan-fluteFact': { en: 'Every pipe sings one note: the longer the pipe, the deeper the note.', fr: 'Chaque tuyau chante une note : plus il est long, plus elle est grave.', ar: 'لِكُلِّ أُنْبُوبٍ نَغْمَةٌ وَاحِدَةٌ، وَالْأُنْبُوبُ الْأَطْوَلُ صَوْتُهُ أَعْمَق.' },
  bagpipesFact: { en: 'The bag is full of air, so the music goes on while the player breathes in.', fr: 'Le sac est plein d’air : la musique continue pendant que le joueur respire.', ar: 'الْقِرْبَةُ مَمْلُوءَةٌ بِالْهَوَاءِ، فَلَا يَتَوَقَّفُ الْعَزْفُ حِينَ يَتَنَفَّسُ الْعَازِف.' },
  'steel-drumFact': { en: 'The first ones were made from old oil barrels.', fr: 'Les premiers ont été fabriqués avec de vieux barils de pétrole.', ar: 'صُنِعَتِ الطُّبُولُ الْأُولَى مِنْ بَرَامِيلِ نَفْطٍ قَدِيمَة.' },
  didgeridooFact: { en: 'It is a long branch, and termites have eaten it hollow.', fr: 'C’est une longue branche que les termites ont creusée.', ar: 'هُوَ غُصْنٌ طَوِيلٌ أَكَلَ النَّمْلُ الْأَبْيَضُ قَلْبَه.' },
  sitarFact: { en: 'Some of its strings are never touched. They hum along by themselves.', fr: 'Certaines cordes vibrent toutes seules, sans qu’on les touche.', ar: 'بَعْضُ أَوْتَارِهِ يَهْتَزُّ وَحْدَهُ مِنْ دُونِ أَنْ نَلْمِسَه.' },
  taikoFact: { en: 'Some taiko drums are taller than a grown-up.', fr: 'Certains tambours taiko sont plus grands qu’un adulte.', ar: 'بَعْضُ طُبُولِ التَّايْكُو أَطْوَلُ مِنَ الْكِبَار.' },
  darbukaFact: { en: 'It says “dum” in the middle and “tak” at the edge.', fr: 'Elle fait « doum » au milieu et « tak » sur le bord.', ar: 'تَقُولُ «دُمْ» فِي الْوَسَطِ وَ«تَكْ» عَلَى الْحَافَّة.' },
  mbiraFact: { en: 'We play its metal tongues with our thumbs.', fr: 'On joue sur ses lames de métal avec les pouces.', ar: 'نَعْزِفُ عَلَى أَلْسِنَتِهَا الْمَعْدِنِيَّةِ بِالْإِبْهَامَيْن.' },
  banjoFact: { en: 'African people in America built the first banjos from gourds.', fr: 'Des Africains d’Amérique ont fabriqué les premiers banjos avec des calebasses.', ar: 'صَنَعَ أَفَارِقَةٌ فِي أَمْرِيكَا أَوَّلَ بَانْجُو مِنَ الْقَرْع.' },
  guzhengFact: { en: 'It is more than two thousand years old, and every string has its own little bridge.', fr: 'Il a plus de deux mille ans, et chaque corde a son petit chevalet.', ar: 'عُمْرُهُ أَكْثَرُ مِنْ أَلْفَيْ سَنَةٍ، وَلِكُلِّ وَتَرٍ جِسْرُهُ الصَّغِير.' },
  nayFact: { en: 'It is cut from a reed. People played it in ancient Egypt already.', fr: 'Il est taillé dans un roseau. On en jouait déjà dans l’Égypte ancienne.', ar: 'يُصْنَعُ مِنَ الْقَصَبِ، وَقَدْ عَزَفَ عَلَيْهِ النَّاسُ فِي مِصْرَ الْقَدِيمَة.' },
  qanunFact: { en: 'It has more than sixty strings, and the player plucks them with both hands.', fr: 'Il a plus de soixante cordes, que l’on pince avec les deux mains.', ar: 'لَهُ أَكْثَرُ مِنْ سِتِّينَ وَتَرًا، وَيُعْزَفُ عَلَيْهِ بِالْيَدَيْن.' },
  balalaikaFact: { en: 'Its body has three corners, and it has three strings.', fr: 'Son corps a trois coins, et elle a trois cordes.', ar: 'لِجِسْمِهَا ثَلَاثُ زَوَايَا، وَلَهَا ثَلَاثَةُ أَوْتَار.' },
});
