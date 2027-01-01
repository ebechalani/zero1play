import { definePlural, defineStrings } from '@zero1/i18n';

/**
 * What the companion says. It names what the child did, never says "wrong", and
 * avoids forms of address that depend on being a boy or a girl.
 */
export const PRAISE = {
  firstTry: Object.values(
    defineStrings('player.praise', {
      looked: { en: 'You looked so carefully!', fr: 'Tu as très bien regardé !', ar: 'نَظْرَةٌ دَقِيقَة!' },
      thinking: { en: 'Clever thinking!', fr: 'Bien réfléchi !', ar: 'تَفْكِيرٌ رَائِع!' },
      knew: { en: 'Yes, you knew that one!', fr: 'Oui, tu le savais !', ar: 'نَعَمْ، إِجَابَةٌ صَحِيحَة!' },
      oneGo: { en: 'You did it in one go!', fr: 'Du premier coup !', ar: 'مِنَ الْمُحَاوَلَةِ الْأُولَى!' },
      spotted: { en: 'You spotted it!', fr: 'Tu l’as repéré !', ar: 'هَا هُوَ الْجَوَاب!' },
      exactly: { en: 'That is exactly right!', fr: 'C’est exactement ça !', ar: 'هٰذَا صَحِيحٌ تَمَامًا!' },
      wonderful: { en: 'Wonderful work!', fr: 'Quel beau travail !', ar: 'عَمَلٌ رَائِع!' },
    }),
  ),
  /** For what has no answer: a goal, a match, a picture that somebody has painted. */
  played: Object.values(
    defineStrings('player.praise.played', {
      well: { en: 'Well played!', fr: 'Bien joué !', ar: 'لَعِبٌ رَائِع!' },
      game: { en: 'What a game!', fr: 'Quelle belle partie !', ar: 'يَا لَهَا مِنْ لُعْبَةٍ جَمِيلَة!' },
      lovely: { en: 'Wonderful work!', fr: 'Quel beau travail !', ar: 'عَمَلٌ رَائِع!' },
      watching: { en: 'That was great to watch!', fr: 'C’était beau à voir !', ar: 'مَا أَجْمَلَ هٰذَا!' },
    }),
  ),
  keptTrying: Object.values(
    defineStrings('player.praise.trying', {
      worked: { en: 'You kept trying, and it worked!', fr: 'Tu as continué, et ça a marché !', ar: 'مُحَاوَلَةٌ بَعْدَ مُحَاوَلَةٍ، وَنَجَحْنَا!' },
      learned: { en: 'You found it out yourself!', fr: 'Tu as trouvé par toi-même !', ar: 'وَصَلْنَا إِلَى الْحَلّ!' },
      patient: { en: 'So much patience! Well done.', fr: 'Quelle patience ! Bravo !', ar: 'يَا لَهُ مِنْ صَبْرٍ جَمِيل!' },
    }),
  ),
  withHelp: Object.values(
    defineStrings('player.praise.help', {
      asked: { en: 'Asking for help was a good idea!', fr: 'Demander de l’aide, quelle bonne idée !', ar: 'طَلَبُ الْمُسَاعَدَةِ فِكْرَةٌ جَيِّدَة!' },
      together: { en: 'We did it together!', fr: 'On a réussi ensemble !', ar: 'نَجَحْنَا مَعًا!' },
    }),
  ),
};

/** What is said at the end of a round. A game without a question can also have been lost, so its words fit every end. */
export const praiseFor = (asks: boolean, hints: number, mistakes: number) =>
  !asks ? PRAISE.played : hints > 0 ? PRAISE.withHelp : mistakes > 0 ? PRAISE.keptTrying : PRAISE.firstTry;

export const TRY_AGAIN = Object.values(
  defineStrings('player.retry', {
    almost: { en: 'Almost! Let us look again.', fr: 'Presque ! Regardons encore.', ar: 'اِقْتَرَبْنَا! لِنَنْظُرْ مَرَّةً أُخْرَى.' },
    other: { en: 'Good try. What else could it be?', fr: 'Bel essai ! Et si c’était autre chose ?', ar: 'مُحَاوَلَةٌ جَيِّدَة. لِنُجَرِّبْ جَوَابًا آخَر.' },
    think: { en: 'Hmm, let us think once more.', fr: 'Hmm, réfléchissons encore.', ar: 'لِنُفَكِّرْ مَرَّةً أُخْرَى.' },
    slowly: { en: 'No hurry. Look at each one.', fr: 'Prends ton temps. Regarde bien.', ar: 'لَا دَاعِيَ لِلْعَجَلَة. لِنَنْظُرْ إِلَى كُلِّ وَاحِد.' },
  }),
);

export const K = defineStrings('player', {
  hint: { en: 'Look, here is a little tip!', fr: 'Regarde, voici un petit indice !', ar: 'لِنَنْظُرْ! هَا هِيَ فِكْرَةٌ صَغِيرَة.' },
  shown: { en: 'Look, it goes like this.', fr: 'Regarde, c’est comme ça.', ar: 'هٰكَذَا يَكُونُ الْحَلّ.' },
  goOn: { en: 'Never mind! On we go.', fr: 'Ce n’est pas grave ! On continue.', ar: 'لَا بَأْس! لِنُتَابِعْ.' },
  needHelp: { en: 'Shall I help? Tap the light bulb.', fr: 'Je t’aide ? Touche l’ampoule.', ar: 'هَلْ نَحْتَاجُ إِلَى مُسَاعَدَة؟ لِنَلْمِسِ الْمِصْبَاح.' },
  help: { en: 'Help me', fr: 'Aide-moi', ar: 'مُسَاعَدَة' },
  next: { en: 'Go on', fr: 'Continuer', ar: 'لِنُتَابِعْ' },
  leave: { en: 'Stop playing', fr: 'Arrêter de jouer', ar: 'إِيقَافُ اللَّعِب' },
  leaveTitle: { en: 'Stop playing?', fr: 'On s’arrête ?', ar: 'هَلْ نَتَوَقَّف؟' },
  leaveText: {
    en: 'Your game waits for you here. You can go on later.',
    fr: 'Ton jeu t’attend ici. Tu pourras continuer plus tard.',
    ar: 'اَللُّعْبَةُ تَنْتَظِرُ هُنَا. يُمْكِنُنَا أَنْ نُتَابِعَ لَاحِقًا.',
  },
  stop: { en: 'Stop', fr: 'Arrêter', ar: 'لِنَتَوَقَّفْ' },
  keepPlaying: { en: 'Keep playing', fr: 'Continuer', ar: 'لِنُكْمِلِ اللَّعِب' },
  restart: { en: 'Start again', fr: 'Recommencer', ar: 'مِنَ الْبِدَايَة' },
  soundOn: { en: 'Turn the sound on', fr: 'Activer le son', ar: 'تَشْغِيلُ الصَّوْت' },
  soundOff: { en: 'Turn the sound off', fr: 'Couper le son', ar: 'إِيقَافُ الصَّوْت' },
  timeUp: { en: 'Time is up! Look how much you did.', fr: 'C’est l’heure ! Regarde tout ce que tu as fait.', ar: 'اِنْتَهَى الْوَقْت! كَمْ أَنْجَزْنَا!' },

  picturesMissing: {
    en: 'The pictures of this game are not on this device.',
    fr: 'Les images de ce jeu ne sont pas sur cet appareil.',
    ar: 'صُوَرُ هٰذِهِ اللُّعْبَةِ لَيْسَتْ عَلَى هٰذَا الْجِهَاز.',
  },
  cannotPlay: { en: 'This game cannot start', fr: 'Ce jeu ne peut pas commencer', ar: 'لَا يُمْكِنُ بَدْءُ هٰذِهِ اللُّعْبَة' },
  back: { en: 'Back', fr: 'Retour', ar: 'رُجُوع' },
});

/** How children hear about the three levels. */
export const LEVEL = {
  ...defineStrings('player.level', {
    title: { en: 'Which level?', fr: 'Quel niveau ?', ar: 'أَيَّ مُسْتَوًى نَخْتَار؟' },
    button: { en: 'Level: {name}', fr: 'Niveau : {name}', ar: 'اَلْمُسْتَوَى: {name}' },
    higher: { en: 'One level higher: {name}', fr: 'Un niveau au-dessus : {name}', ar: 'مُسْتَوًى أَعْلَى: {name}' },
  }),
  names: defineStrings('player.level.names', {
    1: { en: 'Easy', fr: 'Facile', ar: 'سَهْل' },
    2: { en: 'Medium', fr: 'Moyen', ar: 'مُتَوَسِّط' },
    3: { en: 'Hard', fr: 'Difficile', ar: 'صَعْب' },
  }),
};

export const DONE = {
  /** By stars: one for finishing, two for doing well, three when nearly everything worked at the first try. */
  titles: defineStrings('player.done', {
    0: { en: 'That was fun!', fr: 'C’était amusant !', ar: 'كَانَ ذٰلِكَ مُمْتِعًا!' },
    1: { en: 'You made it to the end!', fr: 'Tu as tenu jusqu’au bout !', ar: 'وَصَلْنَا إِلَى النِّهَايَة!' },
    2: { en: 'You did really well!', fr: 'Très beau travail !', ar: 'عَمَلٌ جَمِيلٌ جِدًّا!' },
    3: { en: 'Every star is yours!', fr: 'Toutes les étoiles sont pour toi !', ar: 'جَمَعْنَا كُلَّ النُّجُوم!' },
  }),
  ...defineStrings('player.done.actions', {
    nextGame: { en: 'Next game', fr: 'Jeu suivant', ar: 'اَللُّعْبَةُ التَّالِيَة' },
    again: { en: 'Play again', fr: 'Rejouer', ar: 'مَرَّةً أُخْرَى' },
    present: { en: 'A present for you!', fr: 'Un cadeau pour toi !', ar: 'وَصَلَتْ هَدِيَّة!' },
    certificate: { en: 'My certificate', fr: 'Mon diplôme', ar: 'شَهَادَتِي' },
    picture: { en: 'Your picture is in your album.', fr: 'Ton image est dans ton album.', ar: 'صُورَتُنَا الْآنَ فِي الْأَلْبُوم.' },
    pictures: { en: 'Your pictures are in your album.', fr: 'Tes images sont dans ton album.', ar: 'صُوَرُنَا الْآنَ فِي الْأَلْبُوم.' },
    onePresentMore: { en: 'One more present!', fr: 'Encore un cadeau !', ar: 'هَدِيَّةٌ أُخْرَى!' },
  }),
};

export const STORY = defineStrings('player.story', {
  next: { en: 'Next', fr: 'Suivant', ar: 'اَلتَّالِي' },
  leave: { en: 'Leave the story', fr: 'Quitter l’histoire', ar: 'اَلْخُرُوجُ مِنَ الْقِصَّة' },
  theEnd: { en: 'The end', fr: 'Fin', ar: 'اَلنِّهَايَة' },
});

export const SECONDS_LEFT = definePlural('player.timeLeft', {
  en: { one: '{count} second left', other: '{count} seconds left' },
  fr: { one: 'Encore {count} seconde', other: 'Encore {count} secondes' },
  ar: { zero: 'اِنْتَهَى الْوَقْت', one: 'بَقِيَتْ ثَانِيَةٌ وَاحِدَة', two: 'بَقِيَتْ ثَانِيَتَان', few: 'بَقِيَتْ {count} ثَوَانٍ', many: 'بَقِيَتْ {count} ثَانِيَة', other: 'بَقِيَتْ {count} ثَانِيَة' },
});
