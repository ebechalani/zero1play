import { defineStrings } from '@zero1/i18n';
import type { LocalizedText } from '@zero1/core';
import type { WordClass } from './classes.ts';

export const S = defineStrings('quiz', {
  hear: { en: 'Hear it again', fr: 'Réécouter', ar: 'لِنَسْتَمِعْ مَرَّةً أُخْرَى' },
  answers: { en: 'Answers', fr: 'Réponses', ar: 'الْأَجْوِبَة' },
  onward: { en: 'Go on', fr: 'Continuer', ar: 'لِنُتَابِعْ' },
  right: { en: 'Right: {answer}', fr: 'Bonne réponse : {answer}', ar: 'جَوَابٌ صَحِيحٌ: {answer}' },
  left: { en: 'It is one of these: {answers}', fr: 'C’est l’une de ces réponses : {answers}', ar: 'هُوَ أَحَدُ هٰذِهِ الْأَجْوِبَةِ: {answers}' },

  sentence: { en: 'The words of the sentence', fr: 'Les mots de la phrase', ar: 'كَلِمَاتُ الْجُمْلَة' },
  found: { en: 'Found: {n}', fr: 'Trouvés : {n}', ar: 'وَجَدْنَا: {n}' },
  foundOf: { en: 'Found: {n} of {count}', fr: 'Trouvés : {n} sur {count}', ar: 'وَجَدْنَا {n} مِنْ {count}' },
  thereAre: { en: 'How many are there? {count}!', fr: 'Combien y en a-t-il ? {count} !', ar: 'كَمْ عَدَدُهَا؟ {count}!' },

  list: { en: 'Windows with words', fr: 'Des fenêtres avec des mots', ar: 'نَوَافِذُ فِيهَا كَلِمَات' },
  start: { en: 'Go!', fr: 'C’est parti !', ar: 'هَيَّا نَبْدَأ!' },
  watch: { en: 'Look closely …', fr: 'Regarde bien…', ar: 'نَنْظُرُ جَيِّدًا …' },
  seen: { en: 'Did you see the word “{word}”?', fr: 'As-tu vu le mot « {word} » ?', ar: 'هَلْ رَأَيْنَا كَلِمَةَ «{word}»؟' },
  yes: { en: 'Yes', fr: 'Oui', ar: 'نَعَمْ' },
  no: { en: 'No', fr: 'Non', ar: 'لَا' },
  again: { en: 'See the words again', fr: 'Revoir les mots', ar: 'لِنَرَ الْكَلِمَاتِ مَرَّةً أُخْرَى' },
  here: { en: 'Here is “{word}”!', fr: 'Voici « {word} » !', ar: 'هَا هِيَ كَلِمَةُ «{word}»!' },
  nowhere: { en: '“{word}” was not there.', fr: '« {word} » n’y était pas.', ar: 'كَلِمَةُ «{word}» لَمْ تَكُنْ هُنَا.' },

  tick: { en: 'Read each question and tick the right answer.', fr: 'Lis chaque question et coche la bonne réponse.', ar: 'نَقْرَأُ كُلَّ سُؤَالٍ، ثُمَّ نَضَعُ عَلَامَةً عِنْدَ الْجَوَابِ الصَّحِيح.' },
  circle: { en: 'Read each sentence and circle the words that are asked for.', fr: 'Lis chaque phrase et entoure les mots demandés.', ar: 'نَقْرَأُ كُلَّ جُمْلَةٍ، ثُمَّ نُحِيطُ الْكَلِمَاتِ الْمَطْلُوبَةَ بِدَائِرَة.' },
});

interface ClassWords {
  /** The heading on paper. */
  name: LocalizedText;
  /** Exactly one of them is in the sentence. */
  one: LocalizedText;
  all: LocalizedText;
  /** Said about a word that belongs to this class. */
  is: LocalizedText;
  /** What such words do. */
  about: LocalizedText;
}
const words = (en: string, fr: string, ar: string): LocalizedText => ({ en, fr, ar });

export const CLASS_WORDS: Record<WordClass, ClassWords> = {
  noun: {
    name: words('Nouns', 'Les noms', 'الْأَسْمَاء'),
    one: words('Touch the noun.', 'Touche le nom.', 'نَلْمِسُ الِاسْم.'),
    all: words('Touch all the nouns.', 'Touche tous les noms.', 'نَلْمِسُ كُلَّ الْأَسْمَاء.'),
    is: words('“{word}” is a noun.', '« {word} » est un nom.', '«{word}» اِسْم.'),
    about: words('A noun names a person, an animal, a place or a thing.', 'Un nom désigne une personne, un animal, un lieu ou une chose.', 'الِاسْمُ يُسَمِّي إِنْسَانًا أَوْ حَيَوَانًا أَوْ مَكَانًا أَوْ شَيْئًا.'),
  },
  verb: {
    name: words('Verbs', 'Les verbes', 'الْأَفْعَال'),
    one: words('Touch the verb.', 'Touche le verbe.', 'نَلْمِسُ الْفِعْل.'),
    all: words('Touch all the verbs.', 'Touche tous les verbes.', 'نَلْمِسُ كُلَّ الْأَفْعَال.'),
    is: words('“{word}” is a verb.', '« {word} » est un verbe.', '«{word}» فِعْل.'),
    about: words('A verb tells what somebody does.', 'Un verbe dit ce que quelqu’un fait.', 'الْفِعْلُ يُخْبِرُنَا مَاذَا يَحْدُثُ وَمَتَى.'),
  },
  adjective: {
    name: words('Adjectives', 'Les adjectifs', 'الصِّفَات'),
    one: words('Touch the adjective.', 'Touche l’adjectif.', 'نَلْمِسُ الصِّفَة.'),
    all: words('Touch all the adjectives.', 'Touche tous les adjectifs.', 'نَلْمِسُ كُلَّ الصِّفَات.'),
    is: words('“{word}” is an adjective.', '« {word} » est un adjectif.', '«{word}» صِفَة.'),
    about: words('An adjective tells what somebody or something is like.', 'Un adjectif dit comment est quelqu’un ou quelque chose.', 'الصِّفَةُ تُخْبِرُنَا كَيْفَ يَكُونُ الشَّيْء.'),
  },
  pronoun: {
    name: words('Pronouns', 'Les pronoms', 'الضَّمَائِر'),
    one: words('Touch the pronoun.', 'Touche le pronom.', 'نَلْمِسُ الضَّمِير.'),
    all: words('Touch all the pronouns.', 'Touche tous les pronoms.', 'نَلْمِسُ كُلَّ الضَّمَائِر.'),
    is: words('“{word}” is a pronoun.', '« {word} » est un pronom.', '«{word}» ضَمِير.'),
    about: words('A pronoun is a short word that stands for a name.', 'Un pronom est un petit mot qui remplace un nom.', 'الضَّمِيرُ كَلِمَةٌ قَصِيرَةٌ تَحُلُّ مَحَلَّ الِاسْم.'),
  },
  article: {
    name: words('Articles', 'Les articles', 'أَدَوَاتُ التَّعْرِيف'),
    one: words('Touch the article.', 'Touche l’article.', 'نَلْمِسُ أَدَاةَ التَّعْرِيف.'),
    all: words('Touch all the articles.', 'Touche tous les articles.', 'نَلْمِسُ كُلَّ أَدَوَاتِ التَّعْرِيف.'),
    is: words('“{word}” is an article.', '« {word} » est un article.', '«{word}» أَدَاةُ تَعْرِيف.'),
    about: words('An article is a tiny word that comes before a noun.', 'Un article est un tout petit mot placé avant un nom.', 'أَدَاةُ التَّعْرِيفِ تَأْتِي قَبْلَ الِاسْم.'),
  },
  adverb: {
    name: words('Adverbs', 'Les adverbes', 'الظُّرُوف'),
    one: words('Touch the adverb.', 'Touche l’adverbe.', 'نَلْمِسُ الظَّرْف.'),
    all: words('Touch all the adverbs.', 'Touche tous les adverbes.', 'نَلْمِسُ كُلَّ الظُّرُوف.'),
    is: words('“{word}” is an adverb.', '« {word} » est un adverbe.', '«{word}» ظَرْف.'),
    about: words('An adverb tells how or when something happens.', 'Un adverbe dit comment ou quand cela se passe.', 'الظَّرْفُ يُخْبِرُنَا مَتَى يَحْدُثُ الشَّيْءُ وَأَيْن.'),
  },
  particle: {
    name: words('Particles', 'Les particules', 'الْحُرُوف'),
    one: words('Touch the particle.', 'Touche la particule.', 'نَلْمِسُ الْحَرْف.'),
    all: words('Touch all the particles.', 'Touche toutes les particules.', 'نَلْمِسُ كُلَّ الْحُرُوف.'),
    is: words('“{word}” is a particle.', '« {word} » est une particule.', '«{word}» حَرْف.'),
    about: words('A particle links words.', 'Une particule relie les mots.', 'الْحَرْفُ كَلِمَةٌ صَغِيرَةٌ تَرْبِطُ الْكَلِمَاتِ وَتُكَمِّلُ مَعْنَاهَا.'),
  },
};
