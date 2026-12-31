// Level 2. Four answers to read or to hear, and some of them are only there to laugh about.
import type { WorldQuestion } from './index.ts';

export const SECOND: WorldQuestion[] = [
  {
    topic: 'animals',
    en: ['How many legs does a spider have? = 8 / 6 / 4 / 10', 'Insects have six legs. So a spider is not an insect!'],
    fr: ['Combien de pattes a une araignée ? = 8 / 6 / 4 / 10', 'Les insectes ont six pattes. L’araignée n’est donc pas un insecte !'],
    ar: ['كَمْ رِجْلًا لِلْعَنْكَبُوت؟ = 8 / 6 / 4 / 10', 'لِلْحَشَرَاتِ سِتُّ أَرْجُلٍ، فَالْعَنْكَبُوتُ إِذَنْ لَيْسَ حَشَرَة!'],
  },
  {
    topic: 'animals', answers: ['butterfly', 'snail', 'parrot', 'frog'],
    en: ['What does a caterpillar turn into? = a butterfly / a snail / a parrot / a frog', 'Butterflies taste with their feet!'],
    fr: ['En quoi se transforme une chenille ? = en papillon / en escargot / en perroquet / en grenouille', 'Les papillons goûtent avec leurs pattes !'],
    ar: ['إِلَى مَاذَا تَتَحَوَّلُ الْيَرَقَة؟ = إِلَى فَرَاشَة / إِلَى حَلَزُون / إِلَى بَبْغَاء / إِلَى ضِفْدَع', 'الْفَرَاشَاتُ تَذُوقُ الطَّعْمَ بِأَرْجُلِهَا!'],
  },
  {
    topic: 'animals',
    en: ['Who sleeps hanging upside down? = the bat / the cow / the elephant / the penguin', 'A bat has wings, but it is no bird. It feeds its babies with milk.'],
    fr: ['Qui dort suspendu la tête en bas ? = la chauve-souris / la vache / l’éléphant / le manchot', 'La chauve-souris a des ailes, mais ce n’est pas un oiseau : elle allaite ses petits.'],
    ar: ['مَنْ يَنَامُ وَرَأْسُهُ إِلَى الْأَسْفَل؟ = الْخُفَّاش / الْبَقَرَة / الْفِيل / الْبِطْرِيق', 'لِلْخُفَّاشِ جَنَاحَانِ، لٰكِنَّهُ لَيْسَ طَائِرًا، فَهُوَ يُرْضِعُ صِغَارَهُ الْحَلِيب.'],
  },
  {
    topic: 'animals',
    en: ['What does a panda like to eat best? = bamboo / fish soup / cheese / ice cream', 'A panda spends about half of its day eating.'],
    fr: ['Que préfère manger le panda ? = du bambou / de la soupe de poisson / du fromage / de la glace', 'Le panda passe environ la moitié de sa journée à manger.'],
    ar: ['مَا طَعَامُ الْبَانْدَا الْمُفَضَّل؟ = الْخَيْزُرَان / حَسَاءُ السَّمَك / الْجُبْن / الْبُوظَة', 'يَقْضِي الْبَانْدَا نَحْوَ نِصْفِ يَوْمِهِ فِي الْأَكْل.'],
  },
  {
    topic: 'nature', picture: 'flower',
    en: ['Which part of a plant drinks water from the ground? = the roots / the flower / the fruit / the thorns', 'Roots also hold the plant, so that the wind cannot blow it away.'],
    fr: ['Quelle partie de la plante boit l’eau de la terre ? = les racines / la fleur / le fruit / les épines', 'Les racines tiennent aussi la plante, pour que le vent ne l’emporte pas.'],
    ar: ['أَيُّ جُزْءٍ مِنَ النَّبْتَةِ يَشْرَبُ الْمَاءَ مِنَ التُّرَاب؟ = الْجُذُور / الزَّهْرَة / الثَّمَرَة / الْأَشْوَاك', 'وَالْجُذُورُ تُثَبِّتُ النَّبْتَةَ أَيْضًا، فَلَا تَحْمِلُهَا الرِّيح.'],
  },
  {
    topic: 'nature',
    en: ['What is ice made of? = water / glass / sugar / salt', 'Ice floats, because it is lighter than the water around it.'],
    fr: ['De quoi est faite la glace d’un lac gelé ? = d’eau / de verre / de sucre / de sel', 'La glace flotte, car elle est plus légère que l’eau autour d’elle.'],
    ar: ['مِمَّ يَتَكَوَّنُ الْجَلِيد؟ = مِنَ الْمَاء / مِنَ الزُّجَاج / مِنَ السُّكَّر / مِنَ الْمِلْح', 'يَطْفُو الْجَلِيدُ لِأَنَّهُ أَخَفُّ مِنَ الْمَاءِ حَوْلَه.'],
  },
  {
    topic: 'nature', picture: 'tree',
    en: ['What do many trees do in autumn? = They drop their leaves. / They fly south. / They put on a hat. / They go swimming.', 'In spring, new leaves come out of small buds.'],
    fr: ['Que font beaucoup d’arbres en automne ? = Ils perdent leurs feuilles. / Ils s’envolent vers le sud. / Ils mettent un chapeau. / Ils vont nager.', 'Au printemps, de nouvelles feuilles sortent des petits bourgeons.'],
    ar: ['مَاذَا تَفْعَلُ أَشْجَارٌ كَثِيرَةٌ فِي الْخَرِيف؟ = تُسْقِطُ أَوْرَاقَهَا / تَطِيرُ إِلَى الْجَنُوب / تَلْبَسُ قُبَّعَة / تَذْهَبُ لِلسِّبَاحَة', 'فِي الرَّبِيعِ، تَخْرُجُ أَوْرَاقٌ جَدِيدَةٌ مِنْ بَرَاعِمَ صَغِيرَة.'],
  },
  {
    topic: 'nature', picture: 'seed',
    en: ['What does a bean need to start growing? = water and warmth / salt and pepper / shoes and socks / songs and jokes', 'A bean brings its first food along, like a packed lunch.'],
    fr: ['De quoi un haricot a-t-il besoin pour germer ? = d’eau et de chaleur / de sel et de poivre / de chaussures et de chaussettes / de chansons et de blagues', 'Le haricot emporte sa première nourriture avec lui, comme un pique-nique.'],
    ar: ['إِلَى مَاذَا تَحْتَاجُ حَبَّةُ الْفَاصُولِيَاءِ لِتَنْبُت؟ = إِلَى الْمَاءِ وَالدِّفْء / إِلَى الْمِلْحِ وَالْفُلْفُل / إِلَى حِذَاءٍ وَجَوَارِب / إِلَى أَغَانٍ وَنُكَت', 'فِي الْحَبَّةِ طَعَامُهَا الْأَوَّلُ، كَأَنَّهُ زُوَّادَةٌ لِلرِّحْلَة.'],
  },
  {
    topic: 'body', picture: 'face-happy',
    en: ['How many milk teeth do children get? = 20 / 5 / 50 / 100', 'Grown-ups can have up to 32 teeth.'],
    fr: ['Combien de dents de lait ont les enfants ? = 20 / 5 / 50 / 100', 'Les adultes peuvent avoir jusqu’à 32 dents.'],
    ar: ['كَمْ عَدَدُ أَسْنَانِ الْحَلِيبِ عِنْدَ الْأَطْفَال؟ = 20 / 5 / 50 / 100', 'وَقَدْ يَصِلُ عَدَدُ أَسْنَانِ الْكِبَارِ إِلَى 32.'],
  },
  {
    topic: 'body', picture: 'shape-heart',
    en: ['What does the heart do all day? = It pumps the blood. / It tells jokes. / It chews our food. / It counts our steps.', 'It beats about one hundred thousand times every day.'],
    fr: ['Que fait le cœur toute la journée ? = Il pompe le sang. / Il raconte des blagues. / Il mâche nos aliments. / Il compte nos pas.', 'Il bat environ cent mille fois par jour.'],
    ar: ['مَاذَا يَفْعَلُ الْقَلْبُ طَوَالَ الْيَوْم؟ = يَضُخُّ الدَّم / يَرْوِي النُّكَت / يَمْضُغُ الطَّعَام / يَعُدُّ خُطُوَاتِنَا', 'يَدُقُّ الْقَلْبُ نَحْوَ مِئَةِ أَلْفِ مَرَّةٍ كُلَّ يَوْم.'],
  },
  {
    topic: 'body',
    en: ['What holds our body up from the inside? = the bones / the hair / the fingernails / the freckles', 'The smallest bone is in the ear. It is smaller than a grain of rice.'],
    fr: ['Qu’est-ce qui tient notre corps debout, à l’intérieur ? = les os / les cheveux / les ongles / les taches de rousseur', 'Le plus petit os est dans l’oreille. Il est plus petit qu’un grain de riz.'],
    ar: ['مَاذَا يَسْنُدُ جِسْمَنَا مِنَ الدَّاخِل؟ = الْعِظَام / الشَّعْر / الْأَظَافِر / النَّمَش', 'أَصْغَرُ عَظْمَةٍ مَوْجُودَةٌ فِي الْأُذُنِ، وَهِيَ أَصْغَرُ مِنْ حَبَّةِ أَرُزّ.'],
  },
  {
    topic: 'earth', picture: 'earth',
    en: ['What covers most of the Earth? = water / sand / forests / cities', 'That is why the Earth looks blue from space.'],
    fr: ['Qu’est-ce qui recouvre la plus grande partie de la Terre ? = l’eau / le sable / les forêts / les villes', 'C’est pour cela que la Terre paraît bleue vue de l’espace.'],
    ar: ['مَاذَا يُغَطِّي مُعْظَمَ سَطْحِ الْأَرْض؟ = الْمَاء / الرَّمْل / الْغَابَات / الْمُدُن', 'لِذٰلِكَ تَبْدُو الْأَرْضُ زَرْقَاءَ مِنَ الْفَضَاء.'],
  },
  {
    topic: 'earth', picture: 'moon',
    en: ['Why does it get dark in the evening? = Our side of the Earth turns away from the sun. / Somebody switches the sun off. / The sun falls into the sea. / The clouds eat the light.', 'While it is night here, it is day on the other side of the Earth.'],
    fr: ['Pourquoi fait-il nuit le soir ? = Notre côté de la Terre tourne le dos au soleil. / Quelqu’un éteint le soleil. / Le soleil tombe dans la mer. / Les nuages mangent la lumière.', 'Quand il fait nuit ici, il fait jour de l’autre côté de la Terre.'],
    ar: ['لِمَاذَا يَحُلُّ الظَّلَامُ فِي الْمَسَاء؟ = لِأَنَّ جِهَتَنَا مِنَ الْأَرْضِ تَبْتَعِدُ عَنْ ضَوْءِ الشَّمْس / لِأَنَّ أَحَدًا يُطْفِئُ الشَّمْس / لِأَنَّ الشَّمْسَ تَقَعُ فِي الْبَحْر / لِأَنَّ الْغُيُومَ تَأْكُلُ الضَّوْء', 'عِنْدَمَا يَكُونُ اللَّيْلُ هُنَا، يَكُونُ النَّهَارُ فِي الْجِهَةِ الْأُخْرَى مِنَ الْأَرْض.'],
  },
  {
    topic: 'earth', picture: 'giraffe',
    en: ['Where do giraffes live in the wild? = in Africa / in Antarctica / in Europe / at the North Pole', 'Africa also has the largest hot desert of all: the Sahara.'],
    fr: ['Où vivent les girafes sauvages ? = en Afrique / en Antarctique / en Europe / au pôle Nord', 'L’Afrique a aussi le plus grand désert chaud du monde : le Sahara.'],
    ar: ['أَيْنَ تَعِيشُ الزَّرَافَاتُ فِي الطَّبِيعَة؟ = فِي إِفْرِيقِيَا / فِي الْقَارَّةِ الْقُطْبِيَّةِ الْجَنُوبِيَّة / فِي أُورُوبَّا / فِي الْقُطْبِ الشَّمَالِيّ', 'وَفِي إِفْرِيقِيَا أَيْضًا أَكْبَرُ صَحْرَاءَ حَارَّةٍ فِي الْعَالَمِ: الصَّحْرَاءُ الْكُبْرَى.'],
  },
  {
    topic: 'earth', picture: 'sun',
    en: ['How long does the Earth need for one trip around the sun? = a year / an hour / a day / a week', 'On each birthday, you have been around the sun once more!'],
    fr: ['Combien de temps met la Terre pour faire le tour du soleil ? = un an / une heure / un jour / une semaine', 'À chaque anniversaire, tu as fait un tour de plus autour du soleil !'],
    ar: ['كَمْ تَحْتَاجُ الْأَرْضُ لِتَدُورَ حَوْلَ الشَّمْسِ مَرَّةً وَاحِدَة؟ = سَنَة / سَاعَة / يَوْمًا / أُسْبُوعًا', 'فِي كُلِّ عِيدِ مِيلَادٍ، نَكُونُ قَدْ دُرْنَا حَوْلَ الشَّمْسِ مَرَّةً أُخْرَى!'],
  },
  {
    topic: 'life', picture: 'traffic-light',
    en: ['What does the red traffic light tell us? = Stop and wait! / Run fast! / Sing a song! / Close your eyes!', 'The first traffic light stood in London in 1868. It burned gas.'],
    fr: ['Que nous dit le feu rouge ? = Arrête-toi et attends ! / Cours vite ! / Chante une chanson ! / Ferme les yeux !', 'Le premier feu se trouvait à Londres, en 1868. Il marchait au gaz.'],
    ar: ['مَاذَا تَقُولُ لَنَا الْإِشَارَةُ الْحَمْرَاء؟ = نَقِفُ وَنَنْتَظِر / نَرْكُضُ بِسُرْعَة / نُغَنِّي أُغْنِيَة / نُغْمِضُ عُيُونَنَا', 'أَوَّلُ إِشَارَةِ مُرُورٍ كَانَتْ فِي لَنْدَنَ عَامَ 1868، وَكَانَتْ تَعْمَلُ بِالْغَاز.'],
  },
  {
    topic: 'life', picture: 'bread',
    en: ['What do bakers make bread from? = flour / snow / sand / paper', 'Tiny bubbles in the dough make the bread soft.'],
    fr: ['Avec quoi le boulanger fait-il le pain ? = de la farine / de la neige / du sable / du papier', 'De minuscules bulles dans la pâte rendent le pain moelleux.'],
    ar: ['مِمَّ يَصْنَعُ الْخَبَّازُ الْخُبْز؟ = مِنَ الطَّحِين / مِنَ الثَّلْج / مِنَ الرَّمْل / مِنَ الْوَرَق', 'فُقَاعَاتٌ صَغِيرَةٌ فِي الْعَجِينِ تَجْعَلُ الْخُبْزَ طَرِيًّا.'],
  },
  {
    topic: 'life', picture: 'clock',
    en: ['How many minutes are there in one hour? = 60 / 10 / 30 / 100', 'In this time, the long hand of the clock goes around once.'],
    fr: ['Combien de minutes y a-t-il dans une heure ? = 60 / 10 / 30 / 100', 'Pendant ce temps, la grande aiguille fait un tour complet.'],
    ar: ['كَمْ دَقِيقَةً فِي السَّاعَةِ الْوَاحِدَة؟ = 60 / 10 / 30 / 100', 'فِي هٰذَا الْوَقْتِ، يَدُورُ الْعَقْرَبُ الطَّوِيلُ دَوْرَةً كَامِلَة.'],
  },
];
