import { defineStrings } from '@zero1/i18n';

/** What children hear, and what is read out to those who cannot see the board. */
export const S = defineStrings('balance', {
  stick: {
    en: 'Joystick. Drag it, or use the arrow keys, to tilt the board.',
    fr: 'Manette. Fais-la glisser, ou utilise les flèches, pour pencher le plateau.',
    ar: 'عَصَا التَّوْجِيه. نَسْحَبُهَا أَوْ نَسْتَعْمِلُ الْأَسْهُمَ لِنُمِيلَ اللَّوْح.',
  },
  board: { en: 'The board with the ball', fr: 'Le plateau avec la bille', ar: 'اَللَّوْحُ وَالْكُرَة' },
  tilt: { en: 'Tilt the tablet', fr: 'Pencher la tablette', ar: 'إِمَالَةُ الْجِهَاز' },
  order: { en: 'The numbers in their order', fr: 'Les nombres dans l’ordre', ar: 'اَلْأَعْدَادُ بِالتَّرْتِيب' },
  /** A number of the row that nobody has found yet. */
  hidden: { en: 'still hidden', fr: 'encore caché', ar: 'لَمْ يَظْهَرْ بَعْد' },

  fell: { en: 'Whoops! The ball is back.', fr: 'Oups ! La bille est de retour.', ar: 'أُوه! عَادَتِ الْكُرَة.' },
  flag: { en: 'From now on the ball starts at this flag.', fr: 'Maintenant, la bille repart de ce drapeau.', ar: 'اَلْآنَ تَنْطَلِقُ الْكُرَةُ مِنْ هٰذَا الْعَلَم.' },
  shut: { en: 'The gate is still closed.', fr: 'La barrière est encore fermée.', ar: 'اَلْبَوَّابَةُ مَا زَالَتْ مُغْلَقَة.' },
  missing: { en: 'The gate opens when all the numbers are found.', fr: 'La barrière s’ouvre quand tous les nombres sont trouvés.', ar: 'تَنْفَتِحُ الْبَوَّابَةُ حِينَ نَجِدُ كُلَّ الْأَعْدَاد.' },
  open: { en: 'The gate is open.', fr: 'La barrière est ouverte.', ar: 'اِنْفَتَحَتِ الْبَوَّابَة.' },
  found: { en: '{n}. Yes!', fr: '{n}. Oui !', ar: '{n}. نَعَمْ!' },
  wrong: { en: '{n} comes later.', fr: 'Le {n} vient plus tard.', ar: '{n} يَأْتِي لَاحِقًا.' },
  arrived: { en: 'The ball is at the big flag!', fr: 'La bille est au grand drapeau !', ar: 'وَصَلَتِ الْكُرَةُ إِلَى الْعَلَمِ الْكَبِير!' },

  goUp: { en: 'This way: up', fr: 'Par ici : en haut', ar: 'مِنْ هُنَا: إِلَى الْأَعْلَى' },
  goDown: { en: 'This way: down', fr: 'Par ici : en bas', ar: 'مِنْ هُنَا: إِلَى الْأَسْفَل' },
  goLeft: { en: 'This way: left', fr: 'Par ici : à gauche', ar: 'مِنْ هُنَا: إِلَى الْيَسَار' },
  goRight: { en: 'This way: right', fr: 'Par ici : à droite', ar: 'مِنْ هُنَا: إِلَى الْيَمِين' },
});
