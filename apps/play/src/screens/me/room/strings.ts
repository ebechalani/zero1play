import { defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.room', {
  roomOf: { en: '{name}’s room', fr: 'Chez {name}', ar: 'غُرْفَةُ {name}' },
  myRoom: { en: 'My room', fr: 'Ma chambre', ar: 'غُرْفَتِي' },
  look: { en: 'My look', fr: 'Mon look', ar: 'مَظْهَرِي' },
  trophies: { en: 'My trophies', fr: 'Mes trophées', ar: 'جَوَائِزِي' },
  passport: { en: 'My passport', fr: 'Mon passeport', ar: 'جَوَازُ سَفَرِي' },
  decorate: { en: 'Decorate', fr: 'Décorer', ar: 'لِنُزَيِّنِ الْغُرْفَة' },
  done: { en: 'Done', fr: 'Terminé', ar: 'اِنْتَهَيْنَا' },
  undo: { en: 'Undo', fr: 'Annuler', ar: 'تَرَاجُع' },
  moreLeft: { en: 'More on the left', fr: 'La suite à gauche', ar: 'اَلْمَزِيدُ عَلَى الْيَسَار' },
  moreRight: { en: 'More on the right', fr: 'La suite à droite', ar: 'اَلْمَزِيدُ عَلَى الْيَمِين' },

  hello: { en: 'Hello, {name}!', fr: 'Bonjour {name} !', ar: 'مَرْحَبًا يَا {name}!' },
  helloGuest: { en: 'Hello!', fr: 'Bonjour !', ar: 'مَرْحَبًا!' },
  nameMe: { en: 'Give me a name', fr: 'Donne-moi un nom', ar: 'مَا اسْمِي؟' },
  keepOffer: { en: 'Do you want to keep your things? Then give me a name!', fr: 'Tu veux garder tes affaires ? Alors, donne-moi un nom !', ar: 'هَلْ نَحْتَفِظُ بِكُلِّ هٰذِهِ الْأَشْيَاء؟ لِنَخْتَرْ لِي اسْمًا!' },
  keep: { en: 'Keep my things', fr: 'Garder mes affaires', ar: 'لِنَحْتَفِظْ بِهَا' },
  lovely: { en: 'It is so nice in your room!', fr: 'Qu’on est bien chez toi !', ar: 'مَا أَجْمَلَ هٰذِهِ الْغُرْفَة!' },
  cosy: { en: 'Let’s make it cosy here! The yellow button opens the drawer.', fr: 'Rendons cette chambre douillette ! Le bouton jaune ouvre le tiroir.', ar: 'لِنَجْعَلْ هٰذِهِ الْغُرْفَةَ دَافِئَة! اَلزِّرُّ الْأَصْفَرُ يَفْتَحُ الدُّرْج.' },
  newThings: { en: 'There are new things in the drawer!', fr: 'Il y a des nouveautés dans le tiroir !', ar: 'فِي الدُّرْجِ أَشْيَاءُ جَدِيدَة!' },
  touch: { en: 'Touch your things. Some of them can do something!', fr: 'Touche tes affaires. Certaines savent faire des choses !', ar: 'لِنَلْمِسِ الْأَشْيَاء. بَعْضُهَا يُخْفِي مُفَاجَأَة!' },
  evening: { en: 'Touch the window, and the evening comes!', fr: 'Touche la fenêtre, et le soir arrive !', ar: 'لِنَلْمِسِ النَّافِذَةَ، فَيَأْتِيَ الْمَسَاء!' },
  morning: { en: 'Touch the window, and the morning comes!', fr: 'Touche la fenêtre, et le matin arrive !', ar: 'لِنَلْمِسِ النَّافِذَةَ، فَيَأْتِيَ الصَّبَاح!' },
  next: { en: '{how} Then we get this: {thing}!', fr: '{how} Et voici ce qui nous attend : {thing} !', ar: '{how} وَهٰذَا مَا يَنْتَظِرُنَا: {thing}!' },
  everything: { en: 'You found every single present. Wow!', fr: 'Tu as trouvé tous les cadeaux. Bravo !', ar: 'حَصَلْنَا عَلَى كُلِّ الْهَدَايَا. رَائِع!' },
  letsGo: { en: 'Let’s go!', fr: 'On y va !', ar: 'هَيَّا بِنَا!' },
  window: { en: 'The window: day or night', fr: 'La fenêtre : jour ou nuit', ar: 'اَلنَّافِذَةُ: نَهَارٌ أَوْ لَيْل' },
  goodEvening: { en: 'Good evening!', fr: 'Bonsoir !', ar: 'مَسَاءُ الْخَيْر!' },
  goodMorning: { en: 'Good morning!', fr: 'Bonjour !', ar: 'صَبَاحُ الْخَيْر!' },

  drawer: { en: 'The drawer', fr: 'Le tiroir', ar: 'اَلدُّرْج' },
  furniture: { en: 'Furniture', fr: 'Meubles', ar: 'أَثَاث' },
  plant: { en: 'Plants', fr: 'Plantes', ar: 'نَبَاتَات' },
  pet: { en: 'Pets', fr: 'Animaux', ar: 'حَيَوَانَات' },
  decoration: { en: 'Decorations', fr: 'Déco', ar: 'زِينَة' },
  invention: { en: 'Inventions', fr: 'Inventions', ar: 'اِخْتِرَاعَات' },
  wallpaper: { en: 'Walls', fr: 'Murs', ar: 'جُدْرَان' },
  isNew: { en: '{thing}, new', fr: '{thing}, nouveauté', ar: 'جَدِيد: {thing}' },
  inRoom: { en: '{thing}, in the room: {n}', fr: '{thing}, dans la chambre : {n}', ar: '{thing}، فِي الْغُرْفَة: {n}' },
  notYet: { en: '{thing}, on its way: {have} of {need}', fr: '{thing}, bientôt à toi : {have} sur {need}', ar: '{thing}، فِي الطَّرِيقِ إِلَيْنَا: {have} مِنْ {need}' },
  howFar: { en: '{have} of {need}', fr: '{have} sur {need}', ar: '{have} مِنْ {need}' },

  tapPlace: { en: '{thing}: tap a place', fr: '{thing} : touche un endroit', ar: '{thing}: لِنَلْمِسِ الْمَكَان' },
  putBack: { en: 'Let go, and it is back in the drawer', fr: 'Lâche, et c’est rangé', ar: 'لِنَتْرُكْهُ هُنَا، فَيَعُودَ إِلَى الدُّرْج' },
  isBack: { en: '{thing}: back in the drawer', fr: '{thing} : de retour dans le tiroir', ar: '{thing}: فِي الدُّرْجِ مِنْ جَدِيد' },
  full: { en: 'The room is full! Put something back first.', fr: 'La chambre est pleine ! Range d’abord quelque chose.', ar: 'اِمْتَلَأَتِ الْغُرْفَة! لِنُعِدْ شَيْئًا إِلَى الدُّرْجِ أَوَّلًا.' },
  larger: { en: 'Larger', fr: 'Plus grand', ar: 'أَكْبَر' },
  smaller: { en: 'Smaller', fr: 'Plus petit', ar: 'أَصْغَر' },
  turn: { en: 'Turn around', fr: 'Retourner', ar: 'إِلَى الْجِهَةِ الْأُخْرَى' },
  front: { en: 'To the front', fr: 'Mettre devant', ar: 'إِلَى الْأَمَام' },
  away: { en: 'Back in the drawer', fr: 'Ranger dans le tiroir', ar: 'إِلَى الدُّرْج' },
  change: { en: 'Change this: {thing}', fr: 'Modifier : {thing}', ar: 'تَغْيِير: {thing}' },
  keys: {
    en: 'The arrow keys move it, plus and minus change its size, F turns it around, and Delete puts it back in the drawer.',
    fr: 'Les flèches le déplacent, plus et moins changent sa taille, F le retourne et Suppr le range dans le tiroir.',
    ar: 'اَلْأَسْهُمُ تُحَرِّكُهُ، وَعَلَامَتَا الزَّائِدِ وَالنَّاقِصِ تُغَيِّرَانِ حَجْمَهُ، وَالْحَرْفُ F يُدِيرُهُ، وَمِفْتَاحُ الْحَذْفِ يُعِيدُهُ إِلَى الدُّرْج.',
  },
  notSaved: { en: 'Your room could not be saved', fr: 'Ta chambre n’a pas pu être enregistrée', ar: 'لَمْ نَتَمَكَّنْ مِنْ حِفْظِ الْغُرْفَة' },
});

/** Seen by grown-ups. */
export const S = defineStrings('app.room.info', {
  notSavedText: {
    en: 'The storage of this device may be full. The next change tries again.',
    fr: 'L’espace de stockage de cet appareil est peut-être plein. L’application réessaiera à la prochaine modification.',
    ar: 'ربما امتلأت مساحة التخزين على هذا الجهاز. ستعاد المحاولة مع التغيير التالي.',
  },
});
