// What we say about the Sun, the planets and two of their companions. Sizes and distances are from
// the planetary fact sheets of NASA.
import { defineStrings } from '@zero1/i18n';
import type { SkyId } from './pools.ts';

/** How many Earths fit side by side across it. */
export const WIDTHS: Record<SkyId, number> = {
  sun: 109, mercury: 0.383, venus: 0.949, earth: 1, mars: 0.532, jupiter: 11.21, saturn: 9.45, uranus: 4.01, neptune: 3.88, moon: 0.272, pluto: 0.186,
};

export const SKY_WORDS = defineStrings('discover-sky', {
  sun: { en: 'Sun', fr: 'Soleil', ar: 'الشَّمْس' },
  mercury: { en: 'Mercury', fr: 'Mercure', ar: 'عُطَارِد' },
  venus: { en: 'Venus', fr: 'Vénus', ar: 'الزُّهَرَة' },
  earth: { en: 'Earth', fr: 'Terre', ar: 'الْأَرْض' },
  mars: { en: 'Mars', fr: 'Mars', ar: 'الْمِرِّيخ' },
  jupiter: { en: 'Jupiter', fr: 'Jupiter', ar: 'الْمُشْتَرِي' },
  saturn: { en: 'Saturn', fr: 'Saturne', ar: 'زُحَل' },
  uranus: { en: 'Uranus', fr: 'Uranus', ar: 'أُورَانُوس' },
  neptune: { en: 'Neptune', fr: 'Neptune', ar: 'نِبْتُون' },
  moon: { en: 'Moon', fr: 'Lune', ar: 'الْقَمَر' },
  pluto: { en: 'Pluto', fr: 'Pluton', ar: 'بْلُوتُو' },

  sunSize: { en: 'More than a hundred Earths fit side by side across the Sun.', fr: 'Plus de cent Terres côte à côte : voilà la largeur du Soleil !', ar: 'عَرْضُ الشَّمْسِ أَكْبَرُ مِنْ عَرْضِ مِئَةِ أَرْض.' },
  mercurySize: { en: 'The smallest planet. It is only a little bigger than our Moon.', fr: 'La plus petite planète, à peine plus grande que notre Lune.', ar: 'أَصْغَرُ الْكَوَاكِبِ، وَهُوَ أَكْبَرُ مِنْ قَمَرِنَا بِقَلِيل.' },
  venusSize: { en: 'Almost as big as the Earth.', fr: 'Presque aussi grande que la Terre.', ar: 'حَجْمُهَا قَرِيبٌ مِنْ حَجْمِ الْأَرْض.' },
  earthSize: { en: 'This is our home.', fr: 'C’est notre maison.', ar: 'هٰذَا بَيْتُنَا.' },
  marsSize: { en: 'About half as wide as the Earth.', fr: 'Environ deux fois moins large que la Terre.', ar: 'عَرْضُهُ نِصْفُ عَرْضِ الْأَرْضِ تَقْرِيبًا.' },
  jupiterSize: { en: 'The biggest planet. Eleven Earths fit side by side across it.', fr: 'La plus grande planète : onze Terres côte à côte !', ar: 'أَكْبَرُ الْكَوَاكِب. يَتَّسِعُ عَرْضُهُ لِإِحْدَى عَشْرَةَ أَرْضًا.' },
  saturnSize: { en: 'Nine Earths fit side by side across it.', fr: 'Il faut neuf Terres côte à côte pour faire sa largeur.', ar: 'يَتَّسِعُ عَرْضُهُ لِتِسْعِ أَرَاضٍ.' },
  uranusSize: { en: 'Four Earths fit side by side across it.', fr: 'Il faut quatre Terres côte à côte pour faire sa largeur.', ar: 'يَتَّسِعُ عَرْضُهُ لِأَرْبَعِ أَرَاضٍ.' },
  neptuneSize: { en: 'Almost four Earths fit side by side across it.', fr: 'Il faut presque quatre Terres côte à côte pour faire sa largeur.', ar: 'يَتَّسِعُ عَرْضُهُ لِأَرْبَعِ أَرَاضٍ تَقْرِيبًا.' },
  moonSize: { en: 'About a quarter as wide as the Earth.', fr: 'Environ quatre fois moins large que la Terre.', ar: 'عَرْضُهُ رُبْعُ عَرْضِ الْأَرْضِ تَقْرِيبًا.' },
  plutoSize: { en: 'A dwarf planet, even smaller than our Moon.', fr: 'Une planète naine, encore plus petite que notre Lune.', ar: 'كَوْكَبٌ قَزَمٌ، وَهُوَ أَصْغَرُ مِنْ قَمَرِنَا.' },

  sunFact: { en: 'The Sun is a star. It gives us light and warmth.', fr: 'Le Soleil est une étoile. Il nous donne la lumière et la chaleur.', ar: 'الشَّمْسُ نَجْمٌ يُعْطِينَا النُّورَ وَالدِّفْء.' },
  mercuryFact: { en: 'It is the closest to the Sun, and its year lasts only 88 days.', fr: 'C’est la plus proche du Soleil, et son année ne dure que 88 jours.', ar: 'هُوَ الْأَقْرَبُ إِلَى الشَّمْسِ، وَسَنَتُهُ 88 يَوْمًا فَقَطْ.' },
  venusFact: { en: 'Venus is the hottest planet, hotter than a pizza oven.', fr: 'Vénus est la planète la plus chaude, plus chaude qu’un four à pizza.', ar: 'الزُّهَرَةُ أَشَدُّ الْكَوَاكِبِ حَرَارَةً، أَشَدُّ مِنْ فُرْنِ الْبِيتْزَا.' },
  earthFact: { en: 'It is the only planet we know with plants, animals and people.', fr: 'C’est la seule planète connue avec des plantes, des animaux et des gens.', ar: 'هِيَ الْكَوْكَبُ الْوَحِيدُ الَّذِي نَعْرِفُ فِيهِ نَبَاتَاتٍ وَحَيَوَانَاتٍ وَبَشَرًا.' },
  marsFact: { en: 'Mars is the red planet. Its dust is red like rust.', fr: 'Mars est la planète rouge. Sa poussière est rouge comme la rouille.', ar: 'الْمِرِّيخُ هُوَ الْكَوْكَبُ الْأَحْمَرُ، وَغُبَارُهُ أَحْمَرُ كَالصَّدَأ.' },
  jupiterFact: { en: 'Its big red spot is a storm that is wider than the Earth.', fr: 'Sa grande tache rouge est une tempête plus large que la Terre.', ar: 'بُقْعَتُهُ الْحَمْرَاءُ عَاصِفَةٌ أَعْرَضُ مِنَ الْأَرْض.' },
  saturnFact: { en: 'Its wide, bright rings are made of ice and rock.', fr: 'Ses grands anneaux brillants sont faits de glace et de roche.', ar: 'حَلَقَاتُهُ الْكَبِيرَةُ اللَّامِعَةُ مِنَ الْجَلِيدِ وَالصُّخُور.' },
  uranusFact: { en: 'Uranus lies on its side and rolls around the Sun like a ball.', fr: 'Uranus est couchée sur le côté et roule autour du Soleil comme une balle.', ar: 'أُورَانُوسُ مَائِلٌ عَلَى جَنْبِهِ، يَدُورُ حَوْلَ الشَّمْسِ مِثْلَ كُرَةٍ تَتَدَحْرَج.' },
  neptuneFact: { en: 'It is the farthest from the Sun, and has the fastest winds.', fr: 'C’est la plus loin du Soleil, et ses vents sont les plus rapides.', ar: 'هُوَ الْأَبْعَدُ عَنِ الشَّمْسِ، وَرِيَاحُهُ هِيَ الْأَسْرَع.' },
  moonFact: { en: 'The Moon travels around the Earth. People have walked on it.', fr: 'La Lune tourne autour de la Terre. Des gens ont marché dessus.', ar: 'يَدُورُ الْقَمَرُ حَوْلَ الْأَرْضِ، وَقَدْ مَشَى عَلَيْهِ النَّاس.' },
  plutoFact: { en: 'On Pluto there is a bright plain that looks like a heart.', fr: 'Sur Pluton, une grande plaine claire ressemble à un cœur.', ar: 'عَلَى بْلُوتُو سَهْلٌ لَامِعٌ يُشْبِهُ الْقَلْب.' },

  sunAsk: { en: 'Which one is a star?', fr: 'Qui est une étoile ?', ar: 'أَيُّهَا نَجْم؟' },
  mercuryAsk: { en: 'Which planet is closest to the Sun?', fr: 'Quelle planète est la plus proche du Soleil ?', ar: 'أَيُّ كَوْكَبٍ هُوَ الْأَقْرَبُ إِلَى الشَّمْس؟' },
  venusAsk: { en: 'Which planet is the hottest?', fr: 'Quelle planète est la plus chaude ?', ar: 'أَيُّ كَوْكَبٍ هُوَ الْأَشَدُّ حَرَارَة؟' },
  earthAsk: { en: 'On which planet do we live?', fr: 'Sur quelle planète vivons-nous ?', ar: 'عَلَى أَيِّ كَوْكَبٍ نَعِيش؟' },
  marsAsk: { en: 'Which one is called the red planet?', fr: 'Laquelle appelle-t-on la planète rouge ?', ar: 'مَا هُوَ الْكَوْكَبُ الْأَحْمَر؟' },
  jupiterAsk: { en: 'Which planet is the biggest?', fr: 'Quelle planète est la plus grande ?', ar: 'مَا هُوَ أَكْبَرُ كَوْكَب؟' },
  saturnAsk: { en: 'Which planet has wide, bright rings?', fr: 'Quelle planète a de grands anneaux brillants ?', ar: 'أَيُّ كَوْكَبٍ لَهُ حَلَقَاتٌ كَبِيرَةٌ لَامِعَة؟' },
  uranusAsk: { en: 'Which planet lies on its side?', fr: 'Quelle planète est couchée sur le côté ?', ar: 'أَيُّ كَوْكَبٍ يَمِيلُ عَلَى جَنْبِهِ؟' },
  neptuneAsk: { en: 'Which planet is farthest from the Sun?', fr: 'Quelle planète est la plus loin du Soleil ?', ar: 'أَيُّ كَوْكَبٍ هُوَ الْأَبْعَدُ عَنِ الشَّمْس؟' },
  moonAsk: { en: 'What travels around the Earth?', fr: 'Qu’est-ce qui tourne autour de la Terre ?', ar: 'مَا الَّذِي يَدُورُ حَوْلَ الْأَرْض؟' },
  plutoAsk: { en: 'Which one is a dwarf planet?', fr: 'Laquelle est une planète naine ?', ar: 'مَا هُوَ الْكَوْكَبُ الْقَزَم؟' },

  /** Names inside a sentence. */
  mercuryAfter: { en: 'Which planet comes next after Mercury?', fr: 'Quelle planète vient juste après Mercure ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ عُطَارِد؟' },
  venusAfter: { en: 'Which planet comes next after Venus?', fr: 'Quelle planète vient juste après Vénus ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ الزُّهَرَة؟' },
  earthAfter: { en: 'Which planet comes next after the Earth?', fr: 'Quelle planète vient juste après la Terre ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ الْأَرْض؟' },
  marsAfter: { en: 'Which planet comes next after Mars?', fr: 'Quelle planète vient juste après Mars ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ الْمِرِّيخ؟' },
  jupiterAfter: { en: 'Which planet comes next after Jupiter?', fr: 'Quelle planète vient juste après Jupiter ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ الْمُشْتَرِي؟' },
  saturnAfter: { en: 'Which planet comes next after Saturn?', fr: 'Quelle planète vient juste après Saturne ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ زُحَل؟' },
  uranusAfter: { en: 'Which planet comes next after Uranus?', fr: 'Quelle planète vient juste après Uranus ?', ar: 'أَيُّ كَوْكَبٍ يَأْتِي بَعْدَ أُورَانُوس؟' },
});
