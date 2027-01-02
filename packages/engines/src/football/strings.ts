import { defineStrings } from '@zero1/i18n';

/** Only heard: what the friend calls, and what screen readers read. The game itself needs no written words. */
export const S = defineStrings('football', {
  pitch: {
    en: 'The pitch. Left and right arrows turn the arrow, up and down change the strength, Enter kicks.',
    fr: 'Le terrain. Les flèches gauche et droite tournent la visée, haut et bas changent la force, Entrée tire.',
    ar: 'اَلْمَلْعَب. اَلسَّهْمَانِ الْأَيْمَنُ وَالْأَيْسَرُ لِلِاتِّجَاهِ، وَالْأَعْلَى وَالْأَسْفَلُ لِلْقُوَّةِ، وَمِفْتَاحُ الْإِدْخَالِ لِلرَّكْل.',
  },
  keys: {
    en: 'The keeper moves with the keys A and D.',
    fr: 'Le gardien bouge avec les touches A et D.',
    ar: 'اَلْحَارِسُ يَتَحَرَّكُ بِالْمِفْتَاحَيْنِ A وَD.',
  },
  straight: { en: 'Straight ahead. Strength {power}', fr: 'Tout droit. Force {power}', ar: 'إِلَى الْأَمَام. اَلْقُوَّة: {power}' },
  left: { en: '{degrees} to the left. Strength {power}', fr: '{degrees} vers la gauche. Force {power}', ar: '{degrees} إِلَى الْيَسَار. اَلْقُوَّة: {power}' },
  right: { en: '{degrees} to the right. Strength {power}', fr: '{degrees} vers la droite. Force {power}', ar: '{degrees} إِلَى الْيَمِين. اَلْقُوَّة: {power}' },
  /** Said when a good shot is shown. */
  follow: { en: 'Follow the yellow dots!', fr: 'Suis les points jaunes !', ar: 'لِنَتْبَعِ النِّقَاطَ الصَّفْرَاء!' },
  goal: { en: 'Goal!', fr: 'But !', ar: 'هَدَف!' },
  caught: { en: 'Caught!', fr: 'Arrêté !', ar: 'أَمْسَكَ الْحَارِسُ بِالْكُرَة!' },
  missed: { en: 'Not in. The ball comes back.', fr: 'À côté. Le ballon revient.', ar: 'لَمْ تَدْخُلِ الْكُرَة. هَا هِيَ تَعُود.' },
  goals: { en: 'Goals: {n}', fr: 'Buts : {n}', ar: 'اَلْأَهْدَاف: {n}' },
  saves: { en: 'Balls caught: {n}', fr: 'Ballons arrêtés : {n}', ar: 'اَلْكُرَاتُ الَّتِي أَمْسَكَهَا الْحَارِس: {n}' },
});
