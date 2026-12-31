// Level 1. The answers are things a child knows by sight, so every one of them has a picture.
import type { WorldQuestion } from './index.ts';

export const FIRST: WorldQuestion[] = [
  {
    topic: 'animals', answers: ['cow', 'lion', 'owl', 'snail'],
    en: ['Which animal gives us milk? = the cow / the lion / the owl / the snail', 'On a hot day, a cow can drink a whole bathtub of water!'],
    fr: ['Quel animal nous donne du lait ? = la vache / le lion / le hibou / l’escargot', 'Quand il fait chaud, une vache peut boire une baignoire d’eau !'],
    ar: ['أَيُّ حَيَوَانٍ يُعْطِينَا الْحَلِيب؟ = الْبَقَرَة / الْأَسَد / الْبُومَة / الْحَلَزُون', 'فِي يَوْمٍ حَارٍّ، قَدْ تَشْرَبُ الْبَقَرَةُ حَوْضَ اسْتِحْمَامٍ كَامِلًا مِنَ الْمَاء!'],
  },
  {
    topic: 'animals', answers: ['snail', 'frog', 'monkey', 'hen'],
    en: ['Who carries a house on its back? = the snail / the frog / the monkey / the hen', 'When it is too dry outside, the snail closes its door and sleeps.'],
    fr: ['Qui porte sa maison sur son dos ? = l’escargot / la grenouille / le singe / la poule', 'Quand il fait trop sec dehors, l’escargot ferme sa porte et dort.'],
    ar: ['مَنْ يَحْمِلُ بَيْتَهُ عَلَى ظَهْرِه؟ = الْحَلَزُون / الضِّفْدَع / الْقِرْد / الدَّجَاجَة', 'عِنْدَمَا يَشْتَدُّ الْجَفَافُ، يُغْلِقُ الْحَلَزُونُ بَابَهُ وَيَنَام.'],
  },
  {
    topic: 'animals', answers: ['bee', 'butterfly', 'ladybug', 'frog'],
    en: ['Who makes honey? = the bee / the butterfly / the ladybug / the frog', 'For one jar of honey, bees visit about two million flowers.'],
    fr: ['Qui fabrique le miel ? = l’abeille / le papillon / la coccinelle / la grenouille', 'Pour un pot de miel, les abeilles visitent environ deux millions de fleurs.'],
    ar: ['مَنْ يَصْنَعُ الْعَسَل؟ = النَّحْلَة / الْفَرَاشَة / الدَّعْسُوقَة / الضِّفْدَع', 'مِنْ أَجْلِ مَرْطَبَانِ عَسَلٍ وَاحِدٍ، يَزُورُ النَّحْلُ نَحْوَ مِلْيُونَيْ زَهْرَة.'],
  },
  {
    topic: 'animals', answers: ['giraffe', 'bear', 'crocodile', 'penguin'],
    en: ['Who has a very, very long neck? = the giraffe / the bear / the crocodile / the penguin', 'A giraffe has only seven bones in its neck. So do you!'],
    fr: ['Qui a un très, très long cou ? = la girafe / l’ours / le crocodile / le manchot', 'La girafe n’a que sept os dans le cou. Toi aussi !'],
    ar: ['مَنْ لَهُ رَقَبَةٌ طَوِيلَةٌ جِدًّا؟ = الزَّرَافَة / الدُّبّ / التِّمْسَاح / الْبِطْرِيق', 'فِي رَقَبَةِ الزَّرَافَةِ سَبْعُ عِظَامٍ فَقَطْ، تَمَامًا مِثْلَ رَقَبَتِنَا!'],
  },
  {
    topic: 'nature', answers: ['sun', 'moon', 'cloud', 'kite'],
    en: ['What keeps us warm in the daytime? = the sun / the moon / the cloud / the kite', 'The sun is a star. It looks so big because it is so near.'],
    fr: ['Qu’est-ce qui nous réchauffe pendant la journée ? = le soleil / la lune / le nuage / le cerf-volant', 'Le soleil est une étoile. Il paraît si grand parce qu’il est tout près.'],
    ar: ['مَاذَا يُدْفِئُنَا فِي النَّهَار؟ = الشَّمْس / الْقَمَر / الْغَيْمَة / الطَّائِرَةُ الْوَرَقِيَّة', 'الشَّمْسُ نَجْمَةٌ، وَتَبْدُو كَبِيرَةً لِأَنَّهَا قَرِيبَةٌ مِنَّا.'],
  },
  {
    topic: 'nature', answers: ['rain', 'star', 'ball', 'flower'],
    en: ['What falls from the clouds and makes us wet? = the rain / the star / the ball / the flower', 'Later the water rises into the air again and makes new clouds.'],
    fr: ['Qu’est-ce qui tombe des nuages et nous mouille ? = la pluie / l’étoile / le ballon / la fleur', 'Plus tard, l’eau remonte dans l’air et forme de nouveaux nuages.'],
    ar: ['مَاذَا يَنْزِلُ مِنَ الْغُيُومِ وَيُبَلِّلُنَا؟ = الْمَطَر / النَّجْمَة / الْكُرَة / الزَّهْرَة', 'ثُمَّ يَصْعَدُ الْمَاءُ إِلَى الْهَوَاءِ مِنْ جَدِيدٍ، وَيَصْنَعُ غُيُومًا أُخْرَى.'],
  },
  {
    topic: 'nature', answers: ['tree', 'mushroom', 'carrot', 'fish'],
    en: ['What can grow from an apple seed? = a tree / a mushroom / a carrot / a fish', 'Cut an apple across the middle, and you find a little star.'],
    fr: ['Que peut-il pousser d’un pépin de pomme ? = un arbre / un champignon / une carotte / un poisson', 'Quand on coupe une pomme en travers, on trouve une petite étoile.'],
    ar: ['مَاذَا يَنْبُتُ مِنْ بِذْرَةِ التُّفَّاح؟ = شَجَرَة / فُطْر / جَزَرَة / سَمَكَة', 'حِينَ نَقْطَعُ التُّفَّاحَةَ بِالْعَرْضِ، نَجِدُ فِيهَا نَجْمَةً صَغِيرَة.'],
  },
  {
    topic: 'nature', answers: ['rainbow', 'moon', 'mountain', 'leaf'],
    en: ['What has many colours and stretches across the sky? = the rainbow / the moon / the mountain / the leaf', 'To see a rainbow, the sun has to be behind you.'],
    fr: ['Qu’est-ce qui traverse le ciel avec plein de couleurs ? = l’arc-en-ciel / la lune / la montagne / la feuille', 'Pour voir un arc-en-ciel, il faut avoir le soleil dans le dos.'],
    ar: ['مَا الَّذِي يَمْتَدُّ فِي السَّمَاءِ بِأَلْوَانٍ كَثِيرَة؟ = قَوْسُ قُزَح / الْقَمَر / الْجَبَل / الْوَرَقَة', 'لِنَرَى قَوْسَ قُزَحٍ، يَجِبُ أَنْ تَكُونَ الشَّمْسُ خَلْفَنَا.'],
  },
  {
    topic: 'body', answers: ['nose', 'ear', 'hand', 'foot'],
    en: ['What do we smell a flower with? = the nose / the ear / the hand / the foot', 'The nose also warms the air that we breathe in.'],
    fr: ['Avec quoi sent-on le parfum d’une fleur ? = le nez / l’oreille / la main / le pied', 'Le nez réchauffe aussi l’air que nous respirons.'],
    ar: ['بِمَاذَا نَشُمُّ الزَّهْرَة؟ = بِالْأَنْف / بِالْأُذُن / بِالْيَد / بِالْقَدَم', 'وَالْأَنْفُ يُدْفِئُ أَيْضًا الْهَوَاءَ الَّذِي نَتَنَفَّسُه.'],
  },
  {
    topic: 'body', answers: ['ear', 'eye', 'mouth', 'foot'],
    en: ['What do we hear music with? = the ears / the eyes / the mouth / the feet', 'A cricket has its ears on its front legs!'],
    fr: ['Avec quoi entend-on la musique ? = les oreilles / les yeux / la bouche / les pieds', 'Le grillon, lui, a ses oreilles sur les pattes de devant !'],
    ar: ['بِمَاذَا نَسْمَعُ الْمُوسِيقَى؟ = بِالْأُذُن / بِالْعَيْن / بِالْفَم / بِالْقَدَم', 'أَمَّا صَرَّارُ اللَّيْلِ، فَأُذُنَاهُ فِي سَاقَيْهِ الْأَمَامِيَّتَيْن!'],
  },
  {
    topic: 'body', answers: ['number-5', 'number-2', 'number-3', 'number-10'],
    en: ['How many fingers are on one hand, with the thumb? = five / two / three / ten', 'Every finger has its own pattern. Nobody else has the same!'],
    fr: ['Combien de doigts y a-t-il sur une main ? = cinq / deux / trois / dix', 'Chaque doigt a son propre dessin. Personne d’autre n’a le même !'],
    ar: ['كَمْ إِصْبَعًا فِي الْيَدِ الْوَاحِدَة؟ = خَمْس / اثْنَتَان / ثَلَاث / عَشْر', 'لِكُلِّ إِصْبَعٍ بَصْمَةٌ خَاصَّةٌ لَا تُشْبِهُ أَيَّ بَصْمَةٍ أُخْرَى!'],
  },
  {
    topic: 'earth', answers: ['ball', 'book', 'pencil', 'shape-star'],
    en: ['What does the Earth look like from space? = like a ball / like a book / like a pencil / like a star with points', 'It is a tiny bit wider around its middle, but nobody can see that.'],
    fr: ['À quoi ressemble la Terre vue de l’espace ? = à un ballon / à un livre / à un crayon / à une étoile à cinq branches', 'Elle est un tout petit peu plus large au milieu, mais cela ne se voit pas.'],
    ar: ['مَاذَا تُشْبِهُ الْأَرْضُ مِنَ الْفَضَاء؟ = كُرَة / كِتَابًا / قَلَمًا / نَجْمَةً لَهَا رُؤُوس', 'وَهِيَ أَعْرَضُ قَلِيلًا عِنْدَ وَسَطِهَا، لٰكِنَّ أَحَدًا لَا يُلَاحِظُ ذٰلِك.'],
  },
  {
    topic: 'earth', answers: ['volcano', 'tree', 'mushroom', 'cloud'],
    en: ['Which one can throw out hot, glowing rock? = the volcano / the tree / the mushroom / the cloud', 'There are volcanoes under the sea, too. Some of them become islands.'],
    fr: ['Qui peut cracher de la roche brûlante ? = le volcan / l’arbre / le champignon / le nuage', 'Il y a aussi des volcans sous la mer. Certains deviennent des îles.'],
    ar: ['مَا الَّذِي يَقْذِفُ صُخُورًا حَارَّةً مُتَوَهِّجَة؟ = الْبُرْكَان / الشَّجَرَة / الْفُطْر / الْغَيْمَة', 'وَفِي قَاعِ الْبَحْرِ بَرَاكِينُ أَيْضًا، وَبَعْضُهَا يَصِيرُ جَزِيرَة.'],
  },
  {
    topic: 'earth', answers: ['mountain', 'house', 'tree', 'chair'],
    en: ['Which of these is the tallest? = the mountain / the house / the tree / the chair', 'The highest mountain, Mount Everest, is almost nine kilometres high.'],
    fr: ['Lequel est le plus haut ? = la montagne / la maison / l’arbre / la chaise', 'La plus haute montagne, l’Everest, mesure presque neuf kilomètres.'],
    ar: ['أَيُّهَا الْأَعْلَى؟ = الْجَبَل / الْبَيْت / الشَّجَرَة / الْكُرْسِيّ', 'أَعْلَى جَبَلٍ هُوَ إِفِرِسْت، وَارْتِفَاعُهُ نَحْوُ تِسْعَةِ كِيلُومِتْرَات.'],
  },
  {
    topic: 'earth', answers: ['moon', 'rainbow', 'car', 'cake'],
    en: ['What often shines in the sky at night? = the moon / the rainbow / the car / the cake', 'The moon makes no light of its own. The sun shines on it.'],
    fr: ['Qu’est-ce qui brille souvent dans le ciel la nuit ? = la lune / l’arc-en-ciel / la voiture / le gâteau', 'La lune ne fait pas de lumière elle-même. C’est le soleil qui l’éclaire.'],
    ar: ['مَاذَا يُنِيرُ السَّمَاءَ فِي اللَّيْلِ كَثِيرًا؟ = الْقَمَر / قَوْسُ قُزَح / السَّيَّارَة / الْكَعْكَة', 'الْقَمَرُ لَا يَصْنَعُ ضَوْءًا، بَلِ الشَّمْسُ هِيَ الَّتِي تُضِيئُه.'],
  },
  {
    topic: 'life', answers: ['umbrella', 'spoon', 'lamp', 'cup'],
    en: ['What do we open when it rains? = an umbrella / a spoon / a lamp / a cup', 'Long ago, umbrellas were made against the sun.'],
    fr: ['Qu’est-ce qu’on ouvre quand il pleut ? = un parapluie / une cuillère / une lampe / une tasse', 'Il y a très longtemps, on s’en servait contre le soleil.'],
    ar: ['مَاذَا نَفْتَحُ عِنْدَمَا يَنْزِلُ الْمَطَر؟ = الْمِظَلَّة / الْمِلْعَقَة / الْمِصْبَاح / الْفِنْجَان', 'قَدِيمًا، كَانَ النَّاسُ يَحْمِلُونَهَا لِتَحْمِيَهُمْ مِنَ الشَّمْس.'],
  },
  {
    topic: 'life', answers: ['soap', 'honey', 'bread', 'toothpaste'],
    en: ['What do we wash our hands with? = soap / honey / bread / toothpaste', 'Wash for twenty seconds. That is as long as a short song.'],
    fr: ['Avec quoi se lave-t-on les mains ? = du savon / du miel / du pain / du dentifrice', 'Vingt secondes, c’est parfait : le temps d’une petite chanson.'],
    ar: ['بِمَاذَا نَغْسِلُ أَيْدِيَنَا؟ = بِالصَّابُون / بِالْعَسَل / بِالْخُبْز / بِمَعْجُونِ الْأَسْنَان', 'نَغْسِلُهَا عِشْرِينَ ثَانِيَةً، أَيْ مُدَّةَ أُغْنِيَةٍ قَصِيرَة.'],
  },
  {
    topic: 'life', answers: ['toothbrush', 'key', 'spoon', 'pencil'],
    en: ['What do we brush our teeth with? = a toothbrush / a key / a spoon / a pencil', 'Two minutes in the morning and two in the evening: teeth like that!'],
    fr: ['Avec quoi se brosse-t-on les dents ? = une brosse à dents / une clé / une cuillère / un crayon', 'Deux minutes le matin et deux le soir : les dents adorent ça !'],
    ar: ['بِمَاذَا نُنَظِّفُ أَسْنَانَنَا؟ = بِفُرْشَاةِ الْأَسْنَان / بِالْمِفْتَاح / بِالْمِلْعَقَة / بِالْقَلَم', 'دَقِيقَتَانِ فِي الصَّبَاحِ وَدَقِيقَتَانِ فِي الْمَسَاءِ، وَأَسْنَانُنَا سَعِيدَة!'],
  },
];
