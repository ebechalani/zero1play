import { defineStrings } from '@zero1/i18n';

/** Seen and heard by children. Arabic is fully vowelled. */
export const K = defineStrings('app.home', {
  /** Under the name of the app. Nobody is cut in two at the end of a line. */
  createdBy: {
    en: 'Created by Eddy Bachaalany for Zero1 Education',
    fr: 'Créé par Eddy Bachaalany pour Zero1 Education',
    ar: 'مِنِ ابْتِكَارِ Eddy Bachaalany لِمُؤَسَّسَةِ Zero1 Education',
  },
  places: { en: 'Where to go', fr: 'Où aller', ar: 'إِلَى أَيْنَ نَذْهَب؟' },
  create: { en: 'Create', fr: 'Créer', ar: 'إِنْشَاء' },
  activities: { en: 'My activities', fr: 'Mes activités', ar: 'أَنْشِطَتِي' },
  world: { en: 'My world', fr: 'Mon monde', ar: 'عَالَمِي' },
  somethingNew: { en: '{name}, something new', fr: '{name}, du nouveau', ar: '{name}، هُنَاكَ جَدِيد' },

  // Zero shows a child around.
  hi: { en: 'Hello! Nice to see you.', fr: 'Bonjour ! Quelle joie de te voir !', ar: 'مَرْحَبًا! مَا أَجْمَلَ أَنْ نَلْتَقِي!' },
  listen: { en: 'Listen to Zero', fr: 'Écouter Zéro', ar: 'لِنَسْتَمِعْ إِلَى زِيرُو' },
  enough: { en: 'Stop listening', fr: 'Arrêter l’écoute', ar: 'إِيقَافُ الِاسْتِمَاع' },
  playSays: { en: 'Play! Here you visit all the worlds.', fr: 'Jouer ! Ici, tu visites tous les mondes.', ar: 'لِنَلْعَبْ! مِنْ هُنَا نَزُورُ كُلَّ الْعَوَالِم.' },
  createSays: { en: 'Create! In the workshop, new games are made.', fr: 'Créer ! Dans l’atelier, on fabrique de nouveaux jeux.', ar: 'إِنْشَاء! فِي الْوَرْشَةِ نَصْنَعُ أَلْعَابًا جَدِيدَة.' },
  activitiesSays: { en: 'My activities! The chest keeps your own games.', fr: 'Mes activités ! Le coffre garde tes jeux à toi.', ar: 'أَنْشِطَتِي! فِي الصُّنْدُوقِ أَلْعَابُنَا الْمَحْفُوظَة.' },
  packsSays: { en: 'Zero1 Packs! The balloon brings more games.', fr: 'Packs Zero1 ! La montgolfière apporte d’autres jeux.', ar: 'حُزَمُ زِيرُو وَنْ! اَلْمُنْطَادُ يَحْمِلُ أَلْعَابًا أُخْرَى.' },
  worldSays: { en: 'My world! This house belongs to you.', fr: 'Mon monde ! Cette maison est à toi.', ar: 'عَالَمِي! هٰذَا الْبَيْتُ لَنَا.' },

  // Zero asks who is playing. The last answer leads to everybody else and to a new player.
  others: { en: 'Others', fr: 'Autres', ar: 'آخَرُون' },

  // One offers to go on.
  keepPlaying: { en: 'Keep playing', fr: 'Continuer la partie', ar: 'لِنُكْمِلِ اللُّعْبَة' },
  nextGame: { en: 'Your next game', fr: 'Ton prochain jeu', ar: 'اَللُّعْبَةُ التَّالِيَة' },
  newInClass: { en: 'New in your class', fr: 'Nouveau dans ta classe', ar: 'جَدِيدٌ فِي صَفِّنَا' },

  // The first start.
  language: { en: 'Choose a language', fr: 'Choisis une langue', ar: 'لِنَخْتَرْ لُغَة' },
  hello: { en: 'Hello!', fr: 'Bonjour !', ar: 'مَرْحَبًا!' },
  otherLanguage: { en: 'Another language', fr: 'Une autre langue', ar: 'لُغَةٌ أُخْرَى' },

  // Small things at the edges.
  settings: { en: 'Small settings', fr: 'Petits réglages', ar: 'إِعْدَادَاتٌ سَرِيعَة' },
  languages: { en: 'Language', fr: 'Langue', ar: 'اَللُّغَة' },
  mute: { en: 'Turn the sound off', fr: 'Couper le son', ar: 'إِيقَافُ الصَّوْت' },
  unmute: { en: 'Turn the sound on', fr: 'Remettre le son', ar: 'تَشْغِيلُ الصَّوْت' },
  soundIsOff: { en: 'The sound is off', fr: 'Le son est coupé', ar: 'اَلصَّوْتُ مُتَوَقِّف' },
  soundIsOn: { en: 'The sound is on', fr: 'Le son est activé', ar: 'اَلصَّوْتُ يَعْمَل' },
  moreSound: { en: 'Volume and voice', fr: 'Volume et voix', ar: 'مُسْتَوَى الصَّوْتِ وَالْقِرَاءَة' },
  access: { en: 'Accessibility', fr: 'Accessibilité', ar: 'سُهُولَةُ الِاسْتِخْدَام' },
  fullScreen: { en: 'Full screen', fr: 'Plein écran', ar: 'مِلْءُ الشَّاشَة' },
  leaveFullScreen: { en: 'Leave full screen', fr: 'Quitter le plein écran', ar: 'إِنْهَاءُ مِلْءِ الشَّاشَة' },
});

/** Read by grown-ups. */
export const S = defineStrings('app.home.info', {
  status: { en: 'Internet and new games', fr: 'Internet et nouveautés', ar: 'الإنترنت والألعاب الجديدة' },
  ready: { en: 'Works offline', fr: 'Fonctionne sans internet', ar: 'يعمل بلا إنترنت' },
  readyText: { en: 'The app is stored on this device and works without the internet.', fr: 'L’application est enregistrée sur cet appareil et fonctionne sans internet.', ar: 'التطبيق محفوظ على هذا الجهاز ويعمل من دون إنترنت.' },
  offline: { en: 'No internet', fr: 'Pas d’internet', ar: 'لا إنترنت' },
  offlineText: { en: 'There is no internet right now. Everything on this device still works.', fr: 'Il n’y a pas d’internet en ce moment. Tout ce qui est sur cet appareil fonctionne toujours.', ar: 'لا يوجد إنترنت الآن. كل ما على هذا الجهاز ما زال يعمل.' },
  online: { en: 'Online', fr: 'En ligne', ar: 'متصل' },
  onlineText: { en: 'To open the app, this browser still needs the internet.', fr: 'Pour ouvrir l’application, ce navigateur a encore besoin d’internet.', ar: 'لفتح التطبيق، ما زال هذا المتصفح يحتاج إلى الإنترنت.' },
  lostText: {
    en: 'There is no internet right now, and the app is not stored in this browser yet. Some parts may not open.',
    fr: 'Il n’y a pas d’internet en ce moment et l’application n’est pas encore enregistrée dans ce navigateur. Certaines parties ne s’ouvriront peut-être pas.',
    ar: 'لا يوجد إنترنت الآن، والتطبيق غير محفوظ في هذا المتصفح بعد. وقد لا تفتح بعض أجزائه.',
  },
});
