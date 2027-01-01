import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('counting', {
  /** Stands in the sum where the answer belongs. */
  unknown: { en: '?', fr: '?', ar: '؟' },
  plus: { en: '{a} plus {b}', fr: '{a} plus {b}', ar: '{a} زَائِد {b}' },
  minus: { en: '{a} minus {b}', fr: '{a} moins {b}', ar: '{a} نَاقِص {b}' },
  /** Said at the end. */
  added: { en: '{a} plus {b} makes {n}.', fr: '{a} plus {b} égale {n}.', ar: '{a} زَائِد {b} يُسَاوِي {n}.' },
  taken: { en: '{a} minus {b} makes {n}.', fr: '{a} moins {b} égale {n}.', ar: '{a} نَاقِص {b} يُسَاوِي {n}.' },
  again: { en: 'Watch again', fr: 'Revoir', ar: 'مُشَاهَدَةٌ مِنْ جَدِيد' },

  /** Said to put a number of things into the basket. */
  goal: { en: 'Put {n} into the basket.', fr: 'Mets-en {n} dans le panier.', ar: 'نَضَعُ {n} فِي السَّلَّة.' },
  different: { en: 'That makes {n}. We need {goal}.', fr: 'Ça fait {n}. Il en faut {goal}.', ar: 'هٰذِهِ {n}. نَحْتَاجُ إِلَى {goal}.' },
  /** Said with the first hint. */
  enough: { en: 'That makes {n}. Tap the green button.', fr: 'Ça fait {n}. Touche le bouton vert.', ar: 'هٰذِهِ {n}. نَلْمِسُ الزِّرَّ الْأَخْضَر.' },
  countAll: { en: 'Touch every picture and count.', fr: 'Touche chaque image et compte.', ar: 'نَلْمِسُ كُلَّ صُورَةٍ وَنَعُدّ.' },
  last: { en: 'The last number tells how many there are.', fr: 'Le dernier nombre dit combien il y en a.', ar: 'اَلْعَدَدُ الْأَخِيرُ يَقُولُ كَمْ عَدَدُهَا.' },
  nothing: { en: 'Look, there is nothing here.', fr: 'Regarde, il n’y a rien ici.', ar: 'لَا يُوجَدُ شَيْءٌ هُنَا.' },
  ready: { en: 'Ready', fr: 'C’est prêt', ar: 'اِنْتَهَيْنَا' },
  /** About the keys. */
  howTo: {
    en: 'Press Enter to put it into the basket. In the basket, Enter takes it out again.',
    fr: 'Appuie sur Entrée pour le mettre dans le panier. Dans le panier, Entrée le remet sur la table.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَهُ فِي السَّلَّة. وَإِذَا كَانَ فِي السَّلَّةِ، نَضْغَطُهُ لِنُخْرِجَهُ مِنْهَا.',
  },

  /* Only heard, by children who use a screen reader. */
  thing: { en: 'Thing', fr: 'Objet', ar: 'شَيْء' },
  counted: { en: '{name}, {n}', fr: '{name}, {n}', ar: '{name}، {n}' },
  table: { en: 'On the table', fr: 'Sur la table', ar: 'عَلَى الطَّاوِلَة' },
  group: { en: 'Group {n}', fr: 'Groupe {n}', ar: 'اَلْمَجْمُوعَةُ {n}' },
  empty: { en: 'The table is empty', fr: 'La table est vide', ar: 'اَلطَّاوِلَةُ فَارِغَة' },
  numbers: { en: 'Numbers', fr: 'Nombres', ar: 'اَلْأَعْدَاد' },
  all: { en: '{n}. Everything is counted.', fr: '{n}. Tout est compté.', ar: '{n}. اِنْتَهَى الْعَدّ.' },
  shown: { en: 'The answer: {n}', fr: 'La réponse : {n}', ar: 'اَلْجَوَاب: {n}' },
  gone: { en: 'There were {n}. Gone: {gone}.', fr: 'Il y en avait {n}. Il en est parti {gone}.', ar: 'كَانَ الْعَدَدُ {n}. ذَهَبَ مِنْهُ {gone}.' },
  basket: { en: 'Basket', fr: 'Panier', ar: 'اَلسَّلَّة' },
  inside: { en: 'In the basket: {n}', fr: 'Dans le panier : {n}', ar: 'فِي السَّلَّة: {n}' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('counting.paper', {
  count: { en: 'Count and write the number in the box.', fr: 'Compte et écris le nombre dans la case.', ar: 'نَعُدُّ وَنَكْتُبُ الْعَدَدَ فِي الْمُرَبَّع.' },
  collect: { en: 'Circle as many as the number says.', fr: 'Entoure le nombre d’images demandé.', ar: 'نُحَوِّطُ عَدَدًا مِنَ الصُّوَرِ يُسَاوِي الْعَدَدَ الْمَكْتُوب.' },
  add: { en: 'How many are there altogether? Write the number in the box.', fr: 'Combien y en a-t-il en tout ? Écris le nombre dans la case.', ar: 'كَمْ عَدَدُهَا جَمِيعًا؟ نَكْتُبُ الْعَدَدَ فِي الْمُرَبَّع.' },
  subtract: { en: 'What is crossed out goes away. How many are left?', fr: 'Ce qui est barré s’en va. Combien en reste-t-il ?', ar: 'مَا شُطِبَ يَذْهَب. كَمْ يَبْقَى؟' },
});
