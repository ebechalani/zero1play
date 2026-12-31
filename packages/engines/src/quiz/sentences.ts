// Sentences whose words are all marked with their class. Every word has only one that it can be here: no "fly" that
// is also an insect, no French "le" that stands for somebody, and in Arabic no word that hides a second one, such as
// a joined "and" or a joined pronoun.
//   n noun · v verb · a adjective · p pronoun · t article · d adverb · h Arabic particle · o something else
import type { Difficulty, Lang } from '@zero1/core';

const EN: Record<Difficulty, readonly string[]> = {
  1: [
    'The/t cat/n sleeps/v.',
    'The/t baby/n eats/v.',
    'A/t fish/n swims/v.',
    'The/t boy/n reads/v a/t book/n.',
    'Bees/n make/v honey/n.',
    'The/t girl/n sings/v a/t song/n.',
    'The/t horse/n eats/v grass/n.',
    'My/o father/n opens/v the/t door/n.',
  ],
  2: [
    'The/t farmer/n feeds/v the/t hens/n and/o the/t goats/n.',
    'The/t dog/n barks/v and/o the/t cat/n sleeps/v.',
    'The/t children/n build/v a/t castle/n in/o the/t sand/n.',
    'The/t bird/n sings/v and/o builds/v a/t nest/n.',
    'Grandma/n bakes/v a/t cake/n with/o apples/n and/o honey/n.',
    'The/t teacher/n writes/v a/t word/n on/o the/t board/n.',
    'The/t moon/n and/o the/t stars/n appear/v in/o the/t sky/n.',
    'The/t boy/n washes/v an/t apple/n and/o eats/v a/t pear/n.',
  ],
  3: [
    'The/t small/a mouse/n slowly/d eats/v the/t old/a cheese/n.',
    'She/p always/d drinks/v cold/a milk/n.',
    'They/p quickly/d climb/v a/t tall/a tree/n.',
    'The/t big/a elephant/n gently/d washes/v the/t happy/a baby/n.',
    'We/p often/d sing/v a/t funny/a song/n.',
    'He/p carefully/d paints/v a/t red/a flower/n and/o a/t blue/a bird/n.',
    'The/t brave/a girl/n never/d forgets/v the/t old/a man/n.',
    'I/p quietly/d open/v the/t heavy/a door/n, and/o it/p creaks/v loudly/d.',
  ],
};

const FR: Record<Difficulty, readonly string[]> = {
  1: [
    'Le/t chat/n dort/v.',
    'Le/t bébé/n mange/v.',
    'Un/t poisson/n nage/v.',
    'La/t fille/n ouvre/v un/t livre/n.',
    'Le/t garçon/n chante/v une/t chanson/n.',
    'La/t poule/n pond/v un/t œuf/n.',
    'Le/t cheval/n mange/v une/t pomme/n.',
    'Papa/n prépare/v la/t soupe/n.',
  ],
  2: [
    'Le/t fermier/n nourrit/v les/t poules/n et/o les/t chèvres/n.',
    'Le/t chien/n aboie/v et/o le/t chat/n dort/v.',
    'Les/t enfants/n construisent/v un/t château/n dans/o le/t sable/n.',
    'Un/t oiseau/n chante/v et/o construit/v un/t nid/n.',
    'Mamie/n prépare/v un/t gâteau/n avec/o une/t pomme/n.',
    'La/t maîtresse/n dessine/v une/t fleur/n sur/o le/t tableau/n.',
    'La/t lune/n et/o les/t étoiles/n apparaissent/v dans/o le/t ciel/n.',
    'Le/t garçon/n lave/v une/t pomme/n et/o mange/v une/t banane/n.',
  ],
  3: [
    'La/t petite/a souris/n mange/v lentement/d un/t énorme/a fromage/n.',
    'Elle/p boit/v toujours/d une/t soupe/n chaude/a.',
    'Ils/p grimpent/v rapidement/d sur/o un/t grand/a arbre/n.',
    'Le/t gros/a éléphant/n lave/v doucement/d la/t girafe/n sale/a.',
    'Nous/p chantons/v souvent/d une/t chanson/n drôle/a.',
    'Il/p dessine/v soigneusement/d une/t fleur/n rouge/a et/o un/t oiseau/n bleu/a.',
    'La/t fille/n courageuse/a soigne/v patiemment/d un/t petit/a chien/n.',
    'Je/p pousse/v doucement/d la/t lourde/a porte/n, et/o elle/p grince/v encore/d.',
  ],
};

const AR: Record<Difficulty, readonly string[]> = {
  1: [
    'تَنَامُ/v الْقِطَّةُ/n فِي/h الْبَيْتِ/n.',
    'يَأْكُلُ/v الْوَلَدُ/n التُّفَّاحَ/n.',
    'يَقْرَأُ/v الطِّفْلُ/n الْقِصَّةَ/n.',
    'ذَهَبَ/v الْوَلَدُ/n إِلَى/h الْمَدْرَسَةِ/n.',
    'تَسْبَحُ/v السَّمَكَةُ/n فِي/h الْمَاءِ/n.',
    'جَلَسَ/v الْعُصْفُورُ/n عَلَى/h الشَّجَرَةِ/n.',
    'شَرِبَ/v الْقِطُّ/n الْحَلِيبَ/n.',
    'خَرَجَ/v الْأَرْنَبُ/n مِنَ/h الْحَدِيقَةِ/n.',
  ],
  2: [
    'يَفْتَحُ/v الْمُعَلِّمُ/n الْكِتَابَ/n ثُمَّ/h يَقْرَأُ/v الدَّرْسَ/n.',
    'هَلْ/h يَلْعَبُ/v الْأَطْفَالُ/n فِي/h الْحَدِيقَةِ/n؟',
    'لَا/h يَنَامُ/v الْبُومُ/n فِي/h اللَّيْلِ/n.',
    'سَافَرَ/v الْمُهَنْدِسُ/n مِنْ/h بَيْرُوتَ/n إِلَى/h بَارِيسَ/n.',
    'يَغْسِلُ/v الطَّبَّاخُ/n الْخُضَارَ/n ثُمَّ/h يَطْبُخُ/v الْحَسَاءَ/n.',
    'لَمْ/h يَذْهَبِ/v التِّلْمِيذُ/n إِلَى/h الْمَدْرَسَةِ/n.',
    'يَطِيرُ/v الْعُصْفُورُ/n مِنَ/h الشَّجَرَةِ/n إِلَى/h الْعُشِّ/n.',
    'تَبْحَثُ/v النَّحْلَةُ/n عَنِ/h الزَّهْرَةِ/n فِي/h الْحَقْلِ/n.',
  ],
  // From here on, a noun that describes is called an adjective, and one that stands for a person a pronoun.
  3: [
    'هِيَ/p تَقْرَأُ/v قِصَّةً/n جَمِيلَةً/a.',
    'هُوَ/p يَرْكَبُ/v دَرَّاجَةً/n حَمْرَاءَ/a.',
    'نَحْنُ/p نَسْكُنُ/v فِي/h بَيْتٍ/n كَبِيرٍ/a.',
    'أَنَا/p أُحِبُّ/v الشِّتَاءَ/n الْبَارِدَ/a.',
    'يَحْمِلُ/v الْفِيلُ/n الْكَبِيرُ/a الْفَأْرَ/n الصَّغِيرَ/a.',
    'هِيَ/p تَرْسُمُ/v وَرْدَةً/n حَمْرَاءَ/a فِي/h الدَّفْتَرِ/n الْجَدِيدِ/a.',
    'يَأْكُلُ/v الْأَرْنَبُ/n الْأَبْيَضُ/a الْجَزَرَةَ/n اللَّذِيذَةَ/a.',
    'نَحْنُ/p نَزْرَعُ/v شَجَرَةً/n صَغِيرَةً/a فِي/h الْحَدِيقَةِ/n الْوَاسِعَةِ/a.',
  ],
};

export const SENTENCES: Record<Lang, Record<Difficulty, readonly string[]>> = { en: EN, fr: FR, ar: AR };
