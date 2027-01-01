import { defineStrings, type Phrase } from '@zero1/i18n';
import type { PilotRound } from './logic.ts';

export const S = defineStrings('pilot', {
  engine: { en: 'Engine', fr: 'Moteur', ar: 'الْمُحَرِّك' },
  left: { en: 'Push to the left', fr: 'Pousser vers la gauche', ar: 'الدَّفْعُ إِلَى الْيَسَار' },
  right: { en: 'Push to the right', fr: 'Pousser vers la droite', ar: 'الدَّفْعُ إِلَى الْيَمِين' },
  up: { en: 'Push up', fr: 'Pousser vers le haut', ar: 'الدَّفْعُ إِلَى الْأَعْلَى' },
  down: { en: 'Push down', fr: 'Pousser vers le bas', ar: 'الدَّفْعُ إِلَى الْأَسْفَل' },
  air: { en: 'Air into the tanks: rise', fr: 'De l’air dans les réservoirs : monter', ar: 'هَوَاءٌ فِي الْخَزَّانَات: صُعُود' },
  water: { en: 'Water into the tanks: sink', fr: 'De l’eau dans les réservoirs : descendre', ar: 'مَاءٌ فِي الْخَزَّانَات: نُزُول' },
  faster: { en: 'Propeller: faster', fr: 'Hélice : plus vite', ar: 'الْمِرْوَحَة: أَسْرَع' },
  slower: { en: 'Propeller: slower or back', fr: 'Hélice : moins vite ou en arrière', ar: 'الْمِرْوَحَة: أَبْطَأُ أَوْ إِلَى الْخَلْف' },
  rudder: { en: 'Turn the rudder', fr: 'Tourner le gouvernail', ar: 'تَحْرِيكُ الدَّفَّة' },

  mars: { en: 'Mars pulls more than the Moon', fr: 'Mars attire plus que la Lune', ar: 'الْمِرِّيخُ يَجْذِبُ أَكْثَرَ مِنَ الْقَمَر' },
  earth: { en: 'The Earth pulls strongly', fr: 'La Terre attire très fort', ar: 'الْأَرْضُ تَجْذِبُ بِقُوَّة' },

  landScene: { en: 'A little spaceship above its landing place', fr: 'Un petit vaisseau au-dessus de sa piste', ar: 'مَرْكَبَةٌ فَضَائِيَّةٌ صَغِيرَةٌ فَوْقَ مَكَانِ هُبُوطِهَا' },
  planetsScene: { en: 'A little spaceship, planets and a space station', fr: 'Un petit vaisseau, des planètes et une station spatiale', ar: 'مَرْكَبَةٌ فَضَائِيَّةٌ صَغِيرَةٌ وَكَوَاكِبُ وَمَحَطَّةٌ فَضَائِيَّة' },
  seaScene: { en: 'A submarine in the sea, and a round gate', fr: 'Un sous-marin dans la mer et une porte ronde', ar: 'غَوَّاصَةٌ فِي الْبَحْرِ وَبَوَّابَةٌ مُسْتَدِيرَة' },

  bump: { en: 'Boing! Once more', fr: 'Boing ! On recommence', ar: 'هُوبّ! مَرَّةً أُخْرَى' },
  missed: { en: 'Once around and again', fr: 'Un tour, et on recommence', ar: 'دَوْرَةٌ وَمَرَّةً أُخْرَى' },
  found: { en: 'Found: {n}', fr: 'Trouvé : {n}', ar: 'وَجَدْنَا: {n}' },
  whaleFree: { en: 'The whale is free!', fr: 'La baleine est libre !', ar: 'الْحُوتُ حُرّ!' },
  gateOpen: { en: 'The gate is open', fr: 'La porte est ouverte', ar: 'الْبَوَّابَةُ مَفْتُوحَة' },
  arrived: { en: 'We are there!', fr: 'On y est !', ar: 'وَصَلْنَا!' },

  tipFlame: { en: 'Now hold the flame button: it brakes.', fr: 'Maintenant, garde le doigt sur la flamme : elle freine.', ar: 'الْآنَ نَضْغَطُ زِرَّ اللَّهَب، فَهُوَ يُبْطِئُنَا.' },
  tipSink: { en: 'Let go now, and it sinks by itself.', fr: 'Lâche tout : il descend tout seul.', ar: 'الْآنَ نَتْرُكُ الْأَزْرَار، فَتَنْزِلُ وَحْدَهَا.' },
  tipArrow: { en: 'Push the way the arrow points.', fr: 'Pousse dans le sens de la flèche.', ar: 'نَدْفَعُ فِي اتِّجَاهِ السَّهْم.' },
  tipCoast: { en: 'Just let it fly now.', fr: 'Maintenant, laisse-le voler.', ar: 'الْآنَ نَتْرُكُهَا تَطِير.' },
  tipGlide: { en: 'Let go now. It glides on by itself.', fr: 'Lâche tout maintenant : il avance tout seul.', ar: 'الْآنَ نَتْرُكُ الْأَزْرَار، فَتَسِيرُ وَحْدَهَا.' },
  tipAir: { en: 'Hold the air button, and it rises.', fr: 'Garde le doigt sur le bouton d’air, et il monte.', ar: 'نَضْغَطُ زِرَّ الْهَوَاءِ فَتَصْعَد.' },
  tipWater: { en: 'Hold the water button, and it sinks.', fr: 'Garde le doigt sur le bouton d’eau, et il descend.', ar: 'نَضْغَطُ زِرَّ الْمَاءِ فَتَنْزِل.' },
  tipFaster: { en: 'Turn the propeller faster.', fr: 'Fais tourner l’hélice plus vite.', ar: 'نَجْعَلُ الْمِرْوَحَةَ أَسْرَع.' },
  tipBack: { en: 'Something is still back there. Let’s fetch it!', fr: 'Il reste quelque chose derrière. Allons le chercher !', ar: 'بَقِيَ شَيْءٌ خَلْفَنَا. لِنَعُدْ إِلَيْهِ!' },
  tipSlower: { en: 'Slow the propeller down.', fr: 'Ralentis l’hélice.', ar: 'نُبْطِئُ الْمِرْوَحَة.' },
});

/** True sentences for the end of a round. */
const FACTS: Record<'moon' | 'mars' | 'earth' | 'planets' | 'submarine', Phrase[]> = {
  moon: Object.values(
    defineStrings('pilot-moon', {
      a: { en: 'On the Moon you weigh six times less than on the Earth.', fr: 'Sur la Lune, tu pèses six fois moins que sur la Terre.', ar: 'وَزْنُنَا عَلَى الْقَمَرِ أَقَلُّ بِسِتِّ مَرَّاتٍ مِنْ وَزْنِنَا عَلَى الْأَرْض.' },
      b: { en: 'There is no air on the Moon. A parachute would not help there.', fr: 'Il n’y a pas d’air sur la Lune. Un parachute n’y servirait à rien.', ar: 'لَا يُوجَدُ هَوَاءٌ عَلَى الْقَمَر، فَالْمِظَلَّةُ لَا تَنْفَعُ هُنَاك.' },
      c: { en: 'Footprints on the Moon can stay for millions of years: no wind blows there.', fr: 'Sur la Lune, les traces de pas peuvent rester des millions d’années : il n’y a pas de vent.', ar: 'قَدْ تَبْقَى آثَارُ الْأَقْدَامِ عَلَى الْقَمَرِ مَلَايِينَ السِّنِين، فَلَا رِيحَ هُنَاك.' },
      d: { en: 'The Moon travels around the Earth about once a month.', fr: 'La Lune fait le tour de la Terre en un mois environ.', ar: 'يَدُورُ الْقَمَرُ حَوْلَ الْأَرْضِ مَرَّةً كُلَّ شَهْرٍ تَقْرِيبًا.' },
    }),
  ),
  mars: Object.values(
    defineStrings('pilot-mars', {
      a: { en: 'On Mars you weigh less than half as much as on the Earth.', fr: 'Sur Mars, tu pèses moins de la moitié de ton poids sur la Terre.', ar: 'وَزْنُنَا عَلَى الْمِرِّيخِ أَقَلُّ مِنْ نِصْفِ وَزْنِنَا عَلَى الْأَرْض.' },
      b: { en: 'Mars is red because there is rust in its dust.', fr: 'Mars est rouge parce qu’il y a de la rouille dans sa poussière.', ar: 'الْمِرِّيخُ أَحْمَرُ لِأَنَّ فِي غُبَارِهِ صَدَأً.' },
      c: { en: 'Mars has two small moons.', fr: 'Mars a deux petites lunes.', ar: 'لِلْمِرِّيخِ قَمَرَانِ صَغِيرَان.' },
      d: { en: 'The air on Mars is very thin. It hardly slows a ship down.', fr: 'L’air de Mars est très fin. Il freine à peine un vaisseau.', ar: 'هَوَاءُ الْمِرِّيخِ رَقِيقٌ جِدًّا، فَلَا يَكَادُ يُبْطِئُ الْمَرْكَبَة.' },
    }),
  ),
  earth: Object.values(
    defineStrings('pilot-earth', {
      a: { en: 'The Earth pulls everything towards its middle. That is why things fall down.', fr: 'La Terre attire tout vers son centre. C’est pour cela que les choses tombent.', ar: 'تَجْذِبُ الْأَرْضُ كُلَّ شَيْءٍ نَحْوَ مَرْكَزِهَا، وَلِذٰلِكَ تَسْقُطُ الْأَشْيَاء.' },
      b: { en: 'Air slows down whatever falls. That is how a parachute works.', fr: 'L’air freine tout ce qui tombe. C’est ainsi que marche un parachute.', ar: 'الْهَوَاءُ يُبْطِئُ كُلَّ مَا يَسْقُط، وَهٰكَذَا تَعْمَلُ الْمِظَلَّة.' },
      c: { en: 'Some real rockets land standing up, on their engines, just like this one.', fr: 'Certaines vraies fusées se posent debout grâce à leurs moteurs, comme celle-ci.', ar: 'بَعْضُ الصَّوَارِيخِ الْحَقِيقِيَّةِ يَهْبِطُ وَاقِفًا بِمُحَرِّكَاتِه، مِثْلَ مَرْكَبَتِنَا.' },
      d: { en: 'The Earth pulls about six times as strongly as the Moon.', fr: 'La Terre attire environ six fois plus fort que la Lune.', ar: 'جَذْبُ الْأَرْضِ أَقْوَى مِنْ جَذْبِ الْقَمَرِ بِسِتِّ مَرَّاتٍ تَقْرِيبًا.' },
    }),
  ),
  planets: Object.values(
    defineStrings('pilot-planets', {
      a: { en: 'The heavier a planet is, the more strongly it pulls.', fr: 'Plus une planète est lourde, plus elle attire fort.', ar: 'كُلَّمَا كَانَ الْكَوْكَبُ أَثْقَلَ كَانَ جَذْبُهُ أَقْوَى.' },
      b: { en: 'The closer you come to a planet, the more strongly it pulls you.', fr: 'Plus tu t’approches d’une planète, plus elle t’attire fort.', ar: 'كُلَّمَا اقْتَرَبْنَا مِنَ الْكَوْكَبِ جَذَبَنَا أَكْثَر.' },
      c: { en: 'Real space probes fly past planets to gain speed.', fr: 'De vraies sondes spatiales frôlent des planètes pour prendre de la vitesse.', ar: 'تَمُرُّ الْمَسَابِيرُ الْفَضَائِيَّةُ قُرْبَ الْكَوَاكِبِ لِتَزِيدَ سُرْعَتَهَا.' },
      d: { en: 'The Sun pulls the planets. That is why they travel around it.', fr: 'Le Soleil attire les planètes. C’est pour cela qu’elles tournent autour de lui.', ar: 'الشَّمْسُ تَجْذِبُ الْكَوَاكِب، وَلِذٰلِكَ تَدُورُ حَوْلَهَا.' },
      e: { en: 'Jupiter is the biggest planet that travels around our Sun.', fr: 'Jupiter est la plus grande planète qui tourne autour de notre Soleil.', ar: 'الْمُشْتَرِي أَكْبَرُ كَوْكَبٍ يَدُورُ حَوْلَ شَمْسِنَا.' },
    }),
  ),
  submarine: Object.values(
    defineStrings('pilot-sea', {
      a: { en: 'Water in its tanks makes a submarine heavy, and it sinks. With air it rises.', fr: 'L’eau dans ses réservoirs rend le sous-marin lourd : il descend. Avec de l’air, il monte.', ar: 'الْمَاءُ فِي الْخَزَّانَاتِ يَجْعَلُ الْغَوَّاصَةَ ثَقِيلَةً فَتَنْزِل، وَبِالْهَوَاءِ تَصْعَد.' },
      b: { en: 'Whales breathe air. They have to come up to the top of the sea.', fr: 'Les baleines respirent de l’air. Elles doivent remonter à la surface.', ar: 'الْحِيتَانُ تَتَنَفَّسُ الْهَوَاء، فَتَصْعَدُ إِلَى سَطْحِ الْبَحْر.' },
      c: { en: 'Deep down in the sea it is dark, because hardly any sunlight gets there.', fr: 'Tout au fond de la mer, il fait noir : la lumière du soleil n’y arrive presque pas.', ar: 'فِي أَعْمَاقِ الْبَحْرِ ظَلَام، لِأَنَّ ضَوْءَ الشَّمْسِ لَا يَكَادُ يَصِلُ إِلَيْهَا.' },
      d: { en: 'Air is much lighter than water. That is why bubbles rise.', fr: 'L’air est beaucoup plus léger que l’eau. C’est pour cela que les bulles montent.', ar: 'الْهَوَاءُ أَخَفُّ بِكَثِيرٍ مِنَ الْمَاء، وَلِذٰلِكَ تَصْعَدُ الْفُقَاعَات.' },
      e: { en: 'The deeper you dive, the harder the water presses.', fr: 'Plus on plonge profond, plus l’eau appuie fort.', ar: 'كُلَّمَا غُصْنَا أَعْمَقَ ضَغَطَ الْمَاءُ عَلَيْنَا أَكْثَر.' },
    }),
  ),
};

export function factOf(round: PilotRound): Phrase {
  const facts = FACTS[round.mode === 'land' ? round.place : round.mode];
  return facts[round.fact % facts.length];
}
