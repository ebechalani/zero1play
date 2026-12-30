import { defineStrings } from '@zero1/i18n';

/** Read by children, or read out to them. */
export const K = defineStrings('app.players', {
  title: { en: 'Who is playing?', fr: 'Qui joue ?', ar: 'مَنْ يَلْعَب؟' },
  fresh: { en: 'New player', fr: 'Nouvelle tête', ar: 'وَجْهٌ جَدِيد' },
  guest: { en: 'Guest', fr: 'Sans nom', ar: 'ضَيْف' },
  playAsGuest: { en: 'Just play', fr: 'Jouer sans nom', ar: 'لِنَلْعَبْ بِلَا اسْم' },
  face: { en: 'Choose your face', fr: 'Choisis ta tête', ar: 'لِنَخْتَرْ وَجْهًا' },
  friend: { en: 'Who comes with you?', fr: 'Qui vient avec toi ?', ar: 'مَنْ يَأْتِي مَعَك؟' },
  name: { en: 'What is your name?', fr: 'Comment t’appelles-tu ?', ar: 'مَا اسْمُك؟' },
  nameField: { en: 'Name or nickname', fr: 'Prénom ou surnom', ar: 'اَلِاسْمُ أَوِ اللَّقَب' },
  age: { en: 'How old are you?', fr: 'Quel âge as-tu ?', ar: 'كَمْ عُمْرُك؟' },
  next: { en: 'Next', fr: 'Suivant', ar: 'اَلتَّالِي' },
  done: { en: 'Let us go!', fr: 'C’est parti !', ar: 'هَيَّا بِنَا!' },
  clearName: { en: 'Clear the name', fr: 'Effacer le nom', ar: 'مَسْحُ الِاسْم' },
  surprise: { en: 'Surprise me', fr: 'Au hasard', ar: 'مُفَاجَأَة!' },
  zero: { en: 'Zero', fr: 'Zéro', ar: 'زِيرُو' },
  one: { en: 'One', fr: 'One', ar: 'وَنْ' },
  hello: { en: 'Hello {name}!', fr: 'Bonjour {name} !', ar: 'مَرْحَبًا يَا {name}!' },
  welcome: { en: 'Welcome!', fr: 'Bienvenue !', ar: 'أَهْلًا وَسَهْلًا!' },
  step: { en: 'Step {n} of {count}', fr: 'Étape {n} sur {count}', ar: 'اَلْخُطْوَةُ {n} مِنْ {count}' },
});

/** For the grown-up next to the child. */
export const S = defineStrings('app.players.info', {
  privacy: {
    en: 'A nickname is enough. It stays on this device.',
    fr: 'Un surnom suffit. Il reste sur cet appareil.',
    ar: 'يكفي اسم مستعار. يبقى على هذا الجهاز.',
  },
  full: {
    en: 'There is no more room for new players. A grown-up can delete old ones in the settings.',
    fr: 'Il n’y a plus de place pour de nouveaux joueurs. Un adulte peut en supprimer dans les réglages.',
    ar: 'لم يعد هناك مكان للاعبين جدد. يمكن لأحد الكبار حذف لاعبين قدامى من الإعدادات.',
  },
  failed: { en: 'That did not work. Please try again.', fr: 'Cela n’a pas fonctionné. Réessayez.', ar: 'لم تنجح العملية. حاول من جديد.' },
});
