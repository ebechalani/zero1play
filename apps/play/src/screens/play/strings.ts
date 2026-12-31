import { defineStrings } from '@zero1/i18n';

export const K = defineStrings('app.play', {
  toPath: { en: 'Back to the path', fr: 'Retour au chemin', ar: 'اَلْعَوْدَةُ إِلَى الطَّرِيق' },
  back: { en: 'Back', fr: 'Retour', ar: 'رُجُوع' },
  gone: { en: 'This game has moved away', fr: 'Ce jeu a déménagé', ar: 'اِنْتَقَلَتْ هٰذِهِ اللُّعْبَة' },
  goneText: { en: 'It is not on this device any more. There are many others to discover!', fr: 'Il n’est plus sur cet appareil. Il y en a plein d’autres à découvrir !', ar: 'لَمْ تَعُدْ عَلَى هٰذَا الْجِهَاز. هُنَاكَ أَلْعَابٌ كَثِيرَةٌ أُخْرَى!' },

  start: { en: 'Start', fr: 'Commencer', ar: 'لِنَبْدَأْ' },
  goOn: { en: 'Go on', fr: 'Continuer', ar: 'لِنُتَابِعْ' },
  step: { en: 'Step {n}: {title}', fr: 'Étape {n} : {title}', ar: 'اَلْخُطْوَةُ {n}: {title}' },
  allDone: { en: 'You finished every step!', fr: 'Tu as terminé toutes les étapes !', ar: 'أَنْهَيْنَا كُلَّ الْخُطُوَات!' },
  emptyLesson: { en: 'This lesson has no games yet.', fr: 'Cette leçon n’a pas encore de jeux.', ar: 'لَا أَلْعَابَ فِي هٰذَا الدَّرْسِ بَعْد.' },
  done: { en: 'done', fr: 'terminé', ar: 'اِنْتَهَتْ' },
});

/** For the grown-up nearby. */
export const S = defineStrings('app.play.info', {
  notKept: { en: 'The picture is not in the album', fr: 'L’image n’est pas dans l’album', ar: 'لم تُحفظ الصورة في الألبوم' },
  notKeptText: { en: 'The storage of this device may be full. All the other pictures are still there.', fr: 'Le stockage de cet appareil est peut-être plein. Toutes les autres images sont toujours là.', ar: 'ربما امتلأت مساحة التخزين على هذا الجهاز. جميع الصور الأخرى ما زالت موجودة.' },
  notSaved: { en: 'Your stars could not be saved', fr: 'Les étoiles n’ont pas pu être enregistrées', ar: 'تعذّر حفظ النجوم' },
  notSavedText: { en: 'The storage of this device is full. Free some space, then play again.', fr: 'Le stockage de cet appareil est plein. Libérez de la place, puis rejouez.', ar: 'مساحة التخزين على هذا الجهاز ممتلئة. وفّر مساحة ثم العب من جديد.' },
});
