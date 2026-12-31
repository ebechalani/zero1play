import { defineStrings, type Phrase } from '@zero1/i18n';
import type { EnergyTask } from './energy.ts';
import type { LockTask } from './lock.ts';
import type { WaterTask } from './water.ts';

/** What a scene says: what happened, what is asked, what a button is called, and what is true at the end. */
export interface Words {
  news: Record<string, Phrase>;
  tasks: Record<string, Phrase>;
  names: Record<string, Phrase>;
  fact: Phrase;
}

export const S = defineStrings('lab', {
  waterScene: { en: 'Sea, sky, mountain and a house: the journey of water', fr: 'La mer, le ciel, la montagne et une maison : le voyage de l’eau', ar: 'بَحْرٌ وَسَمَاءٌ وَجَبَلٌ وَبَيْت: رِحْلَةُ الْمَاء' },
  lockScene: { en: 'A canal with a lock', fr: 'Un canal avec une écluse', ar: 'قَنَاةٌ فِيهَا هَوِيس' },
  energyScene: { en: 'A small town and its electricity', fr: 'Une petite ville et son électricité', ar: 'مَدِينَةٌ صَغِيرَةٌ وَكَهْرَبَاؤُهَا' },
  made: { en: 'Made: {n}', fr: 'Produit : {n}', ar: 'نُنْتِج: {n}' },
  used: { en: 'Used: {n}', fr: 'Utilisé : {n}', ar: 'نَسْتَهْلِك: {n}' },
});

const water: Omit<Words, 'fact'> = {
  news: defineStrings('lab-water', {
    rise: { en: 'The sun warms the sea. Water rises and becomes a cloud.', fr: 'Le soleil chauffe la mer. L’eau monte et devient un nuage.', ar: 'تُدَفِّئُ الشَّمْسُ الْبَحْر، فَيَصْعَدُ الْمَاءُ وَيَصِيرُ غَيْمَة.' },
    plants: { en: 'Plants give water back to the air: a new cloud!', fr: 'Les plantes rendent de l’eau à l’air : un nouveau nuage !', ar: 'تُعِيدُ النَّبَاتَاتُ الْمَاءَ إِلَى الْهَوَاء: غَيْمَةٌ جَدِيدَة!' },
    melt: { en: 'The sun melts the snow. It runs into the lake.', fr: 'Le soleil fait fondre la neige. L’eau coule dans le lac.', ar: 'تُذِيبُ الشَّمْسُ الثَّلْج، فَيَجْرِي الْمَاءُ إِلَى الْبُحَيْرَة.' },
    awake: { en: 'Good morning, sun!', fr: 'Bonjour, soleil !', ar: 'صَبَاحَ الْخَيْرِ يَا شَمْس!' },
    shining: { en: 'The sun is shining already.', fr: 'Le soleil brille déjà.', ar: 'الشَّمْسُ مُشْرِقَةٌ الْآن.' },
    noCloud: { en: 'The wind blows, but there is no cloud to push.', fr: 'Le vent souffle, mais il n’y a pas de nuage à pousser.', ar: 'تَهُبُّ الرِّيح، لٰكِنْ لَا غَيْمَةَ لِتَدْفَعَهَا.' },
    held: { en: 'The mountain stops the cloud.', fr: 'La montagne arrête le nuage.', ar: 'الْجَبَلُ يُوقِفُ الْغَيْمَة.' },
    overField: { en: 'The wind pushes the cloud over the flowers.', fr: 'Le vent pousse le nuage au-dessus des fleurs.', ar: 'تَدْفَعُ الرِّيحُ الْغَيْمَةَ فَوْقَ الْأَزْهَار.' },
    overPeak: { en: 'The wind pushes the cloud to the mountain. It is cold up there.', fr: 'Le vent pousse le nuage vers la montagne. Il fait froid là-haut.', ar: 'تَدْفَعُ الرِّيحُ الْغَيْمَةَ نَحْوَ الْجَبَل. الْجَوُّ بَارِدٌ هُنَاك.' },
    rainSea: { en: 'The rain falls back into the sea.', fr: 'La pluie retombe dans la mer.', ar: 'يَعُودُ الْمَطَرُ إِلَى الْبَحْر.' },
    rainField: { en: 'Rain! The flowers drink.', fr: 'De la pluie ! Les fleurs boivent.', ar: 'مَطَر! الْأَزْهَارُ تَشْرَب.' },
    rainPeak: { en: 'Rain falls on the mountain. The river takes it to the lake.', fr: 'La pluie tombe sur la montagne. La rivière l’emporte au lac.', ar: 'يَسْقُطُ الْمَطَرُ عَلَى الْجَبَل، وَيَحْمِلُهُ النَّهْرُ إِلَى الْبُحَيْرَة.' },
    snow: { en: 'It is so cold up there that snow falls.', fr: 'Il fait si froid là-haut qu’il neige.', ar: 'الْجَوُّ بَارِدٌ جِدًّا فِي الْأَعْلَى، فَيَسْقُطُ الثَّلْج.' },
    pump: { en: 'The water is cleaned and pumped up into the tower.', fr: 'L’eau est nettoyée, puis pompée dans le château d’eau.', ar: 'نُنَقِّي الْمَاءَ ثُمَّ نَضُخُّهُ إِلَى الْخَزَّان.' },
    towerFull: { en: 'The water tower is full already.', fr: 'Le château d’eau est déjà plein.', ar: 'الْخَزَّانُ مُمْتَلِئٌ الْآن.' },
    noLake: { en: 'There is no water in the lake to pump up.', fr: 'Il n’y a pas d’eau à pomper dans le lac.', ar: 'لَا مَاءَ فِي الْبُحَيْرَةِ لِنَضُخَّهُ.' },
    shower: { en: 'The water runs down from the tower. Splish, splash!', fr: 'L’eau descend du château d’eau. Splish, splash !', ar: 'يَنْزِلُ الْمَاءُ مِنَ الْخَزَّان. مَا أَجْمَلَ الِاسْتِحْمَام!' },
    noTower: { en: 'The water tower is empty. No water comes.', fr: 'Le château d’eau est vide. Rien ne coule.', ar: 'الْخَزَّانُ فَارِغ، فَلَا يَأْتِي مَاء.' },
    clean: { en: 'The used water is cleaned. Now it may go back to the sea.', fr: 'L’eau usée est nettoyée. Elle peut retourner à la mer.', ar: 'نُنَظِّفُ الْمَاءَ الْمُسْتَعْمَل، ثُمَّ يَعُودُ إِلَى الْبَحْر.' },
    noUsed: { en: 'There is no used water to clean yet.', fr: 'Il n’y a pas encore d’eau usée à nettoyer.', ar: 'لَا يُوجَدُ مَاءٌ مُسْتَعْمَلٌ بَعْد.' },
  }),
  tasks: defineStrings('lab-water-tasks', {
    flowers: { en: 'The flowers are thirsty.', fr: 'Les fleurs ont soif.', ar: 'الْأَزْهَارُ عَطْشَى.' },
    journey: { en: 'Somebody wants a shower. And then: back to the sea!', fr: 'Quelqu’un veut se doucher. Et après : retour à la mer !', ar: 'صَدِيقُنَا يُرِيدُ أَنْ يَسْتَحِمّ، ثُمَّ يَعُودُ الْمَاءُ إِلَى الْبَحْر!' },
    frost: { en: 'Brr! It is winter on the mountain.', fr: 'Brr ! C’est l’hiver sur la montagne.', ar: 'مَا أَشَدَّ الْبَرْد! إِنَّهُ الشِّتَاءُ عَلَى الْجَبَل.' },
    shower: { en: 'No water comes out of the shower. What is missing?', fr: 'Rien ne sort de la douche. Que manque-t-il ?', ar: 'لَا يَنْزِلُ مَاءٌ لِلِاسْتِحْمَام. مَاذَا يَنْقُصُنَا؟' },
    both: { en: 'The flowers are thirsty, and somebody wants a shower.', fr: 'Les fleurs ont soif, et quelqu’un veut se doucher.', ar: 'الْأَزْهَارُ عَطْشَى، وَصَدِيقُنَا يُرِيدُ أَنْ يَسْتَحِمّ.' },
    thaw: { en: 'All the water lies on the mountain as snow. Everybody is waiting for it.', fr: 'Toute l’eau est sur la montagne, en neige. Tout le monde l’attend.', ar: 'كُلُّ الْمَاءِ ثَلْجٌ عَلَى الْجَبَل، وَالْجَمِيعُ يَنْتَظِرُه.' },
    again: { en: 'The water is used up. How does it get clean and back into the shower?', fr: 'L’eau est usée. Comment revient-elle propre dans la douche ?', ar: 'الْمَاءُ صَارَ مُسْتَعْمَلًا. كَيْفَ يَعُودُ نَظِيفًا لِلِاسْتِحْمَام؟' },
  }) satisfies Record<WaterTask, Phrase>,
  names: defineStrings('lab-water-names', {
    sun: { en: 'Sun', fr: 'Soleil', ar: 'الشَّمْس' },
    wind: { en: 'Wind', fr: 'Vent', ar: 'الرِّيح' },
    cloud: { en: 'Cloud', fr: 'Nuage', ar: 'الْغَيْمَة' },
    pump: { en: 'Pump and water tower', fr: 'Pompe et château d’eau', ar: 'الْمِضَخَّةُ وَخَزَّانُ الْمَاء' },
    shower: { en: 'Shower', fr: 'Douche', ar: 'الِاسْتِحْمَام' },
    works: { en: 'Sewage works', fr: 'Station d’épuration', ar: 'مَحَطَّةُ تَنْقِيَةِ الْمَاء' },
  }),
};

const lock: Omit<Words, 'fact'> = {
  news: defineStrings('lab-lock', {
    equal: { en: 'The water is equally high on both sides, so the gate opens.', fr: 'L’eau est à la même hauteur des deux côtés : la porte s’ouvre.', ar: 'الْمَاءُ مُتَسَاوٍ فِي الْجِهَتَيْن، فَتَنْفَتِحُ الْبَوَّابَة.' },
    shut: { en: 'The gate is closed.', fr: 'La porte est fermée.', ar: 'الْبَوَّابَةُ مُغْلَقَةٌ الْآن.' },
    pressure: { en: 'The water is higher on one side. It presses the gate shut.', fr: 'L’eau est plus haute d’un côté. Elle bloque la porte.', ar: 'الْمَاءُ أَعْلَى فِي جِهَة، وَهُوَ يَضْغَطُ عَلَى الْبَوَّابَةِ فَلَا تَنْفَتِح.' },
    still: { en: 'The water is equal on both sides. Nothing flows.', fr: 'L’eau est au même niveau des deux côtés. Rien ne coule.', ar: 'الْمَاءُ مُتَسَاوٍ فِي الْجِهَتَيْن، فَلَا يَجْرِي.' },
    through: { en: 'Another gate is still open. Let’s close it first.', fr: 'Une autre porte est encore ouverte. Fermons-la d’abord.', ar: 'بَوَّابَةٌ أُخْرَى مَا زَالَتْ مَفْتُوحَة. لِنُغْلِقْهَا أَوَّلًا.' },
    nothing: { en: 'The upper chamber has no water to give yet.', fr: 'Le sas du haut n’a pas encore d’eau à donner.', ar: 'الْحُجْرَةُ الْعُلْيَا فَارِغَة، فَلَا يَنْزِلُ مِنْهَا مَاء.' },
    brim: { en: 'The lower chamber is full already.', fr: 'Le sas du bas est déjà plein.', ar: 'الْحُجْرَةُ السُّفْلَى مُمْتَلِئَةٌ الْآن.' },
    rises: { en: 'Water flows in from above. The boat goes up!', fr: 'L’eau arrive d’en haut. Le bateau monte !', ar: 'يَدْخُلُ الْمَاءُ مِنَ الْأَعْلَى، فَيَصْعَدُ الْقَارِب!' },
    sinks: { en: 'Water flows out below. The boat goes down.', fr: 'L’eau s’écoule vers le bas. Le bateau descend.', ar: 'يَخْرُجُ الْمَاءُ إِلَى الْأَسْفَل، فَيَنْزِلُ الْقَارِب.' },
    fills: { en: 'Water flows down into the chamber.', fr: 'L’eau descend dans le sas.', ar: 'يَنْزِلُ الْمَاءُ إِلَى الْحُجْرَةِ فَتَمْتَلِئ.' },
    drains: { en: 'The chamber empties.', fr: 'Le sas se vide.', ar: 'تَفْرَغُ الْحُجْرَةُ مِنَ الْمَاء.' },
    inside: { en: 'The boat sails into the chamber.', fr: 'Le bateau entre dans le sas.', ar: 'يَدْخُلُ الْقَارِبُ إِلَى الْحُجْرَة.' },
    top: { en: 'It has made it up the hill!', fr: 'Le voilà en haut de la colline !', ar: 'وَصَلَ الْقَارِبُ إِلَى أَعْلَى التَّلَّة!' },
    bottom: { en: 'It has made it down into the valley!', fr: 'Le voilà en bas, dans la vallée !', ar: 'وَصَلَ الْقَارِبُ إِلَى الْوَادِي!' },
    closed: { en: 'The gate in front of the boat is closed.', fr: 'La porte devant le bateau est fermée.', ar: 'الْبَوَّابَةُ أَمَامَ الْقَارِبِ مُغْلَقَة.' },
    taken: { en: 'Another boat is in the lock. One after the other!', fr: 'Un autre bateau est dans l’écluse. Chacun son tour !', ar: 'فِي الْهَوِيسِ قَارِبٌ آخَر. كُلُّ قَارِبٍ فِي دَوْرِه!' },
  }),
  tasks: defineStrings('lab-lock-tasks', {
    up: { en: 'The boat wants to go up.', fr: 'Le bateau veut monter.', ar: 'الْقَارِبُ يُرِيدُ أَنْ يَصْعَد.' },
    down: { en: 'The boat wants to go down.', fr: 'Le bateau veut descendre.', ar: 'الْقَارِبُ يُرِيدُ أَنْ يَنْزِل.' },
    full: { en: 'The boat wants to go up, but the chamber is full.', fr: 'Le bateau veut monter, mais le sas est plein.', ar: 'الْقَارِبُ يُرِيدُ أَنْ يَصْعَد، لٰكِنَّ الْحُجْرَةَ مُمْتَلِئَة.' },
    empty: { en: 'The boat wants to go down, but the chamber is empty.', fr: 'Le bateau veut descendre, mais le sas est vide.', ar: 'الْقَارِبُ يُرِيدُ أَنْ يَنْزِل، لٰكِنَّ الْحُجْرَةَ فَارِغَة.' },
    open: { en: 'Somebody has left the wrong gate open.', fr: 'Quelqu’un a laissé la mauvaise porte ouverte.', ar: 'بَقِيَتِ الْبَوَّابَةُ الْأُخْرَى مَفْتُوحَة.' },
    stairs: { en: 'Two chambers: up like on a staircase.', fr: 'Deux sas : on monte comme un escalier.', ar: 'حُجْرَتَان: نَصْعَدُ كَأَنَّنَا عَلَى دَرَج.' },
    meet: { en: 'One boat wants to go up, the other one down.', fr: 'Un bateau veut monter, l’autre descendre.', ar: 'قَارِبٌ يُرِيدُ أَنْ يَصْعَد، وَآخَرُ يُرِيدُ أَنْ يَنْزِل.' },
    'stairs-down': { en: 'Down the water staircase, step by step.', fr: 'On descend l’escalier d’eau, marche après marche.', ar: 'نَنْزِلُ دَرَجَ الْمَاء، دَرَجَةً دَرَجَة.' },
    'stairs-meet': { en: 'Two boats and two chambers. Who goes first?', fr: 'Deux bateaux et deux sas. Qui passe en premier ?', ar: 'قَارِبَانِ وَحُجْرَتَان. مَنْ يَمُرُّ أَوَّلًا؟' },
  }) satisfies Record<LockTask, Phrase>,
  names: defineStrings('lab-lock-names', {
    gate: { en: 'Gate {n}', fr: 'Porte {n}', ar: 'الْبَوَّابَةُ {n}' },
    sluice: { en: 'Sluice {n}', fr: 'Vanne {n}', ar: 'فُتْحَةُ الْمَاءِ {n}' },
    boat: { en: 'Boat {n}', fr: 'Bateau {n}', ar: 'الْقَارِبُ {n}' },
  }),
};

const energy: Omit<Words, 'fact'> = {
  news: defineStrings('lab-energy', {
    solar: { en: 'Sunlight becomes electricity.', fr: 'La lumière du soleil devient de l’électricité.', ar: 'يَصِيرُ ضَوْءُ الشَّمْسِ كَهْرَبَاء.' },
    turbine: { en: 'The wind turns the blades and makes electricity.', fr: 'Le vent fait tourner les pales : voilà de l’électricité.', ar: 'تُدِيرُ الرِّيحُ الْمِرْوَحَةَ فَتُنْتِجُ الْكَهْرَبَاء.' },
    dam: { en: 'Falling water turns a wheel and makes electricity.', fr: 'L’eau qui tombe fait tourner une roue : voilà de l’électricité.', ar: 'يَسْقُطُ الْمَاءُ فَيُدِيرُ عَجَلَةً تُنْتِجُ الْكَهْرَبَاء.' },
    lessWater: { en: 'Less water, less electricity.', fr: 'Moins d’eau, moins d’électricité.', ar: 'مَاءٌ أَقَلّ، كَهْرَبَاءُ أَقَلّ.' },
    off: { en: 'Switched off.', fr: 'C’est éteint.', ar: 'تَوَقَّفَ الْآن.' },
    noSun: { en: 'Clouds hide the sun. The panels get too little light.', fr: 'Les nuages cachent le soleil. Les panneaux manquent de lumière.', ar: 'الْغُيُومُ تَحْجُبُ الشَّمْس، فَلَا يَصِلُ ضَوْءٌ كَافٍ إِلَى الْأَلْوَاح.' },
    sunset: { en: 'The sun has gone down. The panels need light.', fr: 'Le soleil est couché. Les panneaux ont besoin de lumière.', ar: 'غَابَتِ الشَّمْس، وَالْأَلْوَاحُ تَحْتَاجُ إِلَى الضَّوْء.' },
    noWind: { en: 'There is no wind. The blades stand still.', fr: 'Il n’y a pas de vent. Les pales ne tournent pas.', ar: 'لَا رِيحَ الْآن، فَالْمِرْوَحَةُ لَا تَدُور.' },
    mostWater: { en: 'The dam is open all the way.', fr: 'Le barrage est ouvert en grand.', ar: 'السَّدُّ مَفْتُوحٌ كُلُّه.' },
    noWater: { en: 'The dam is closed already.', fr: 'Le barrage est déjà fermé.', ar: 'السَّدُّ مُغْلَقٌ الْآن.' },
    line: { en: 'The transformer sends the electricity into the town.', fr: 'Le transformateur envoie l’électricité vers la ville.', ar: 'يُرْسِلُ الْمُحَوِّلُ الْكَهْرَبَاءَ إِلَى الْمَدِينَة.' },
    lineOn: { en: 'The way into the town is open already.', fr: 'Le chemin vers la ville est déjà ouvert.', ar: 'الطَّرِيقُ إِلَى الْمَدِينَةِ مَفْتُوحٌ الْآن.' },
    noLine: { en: 'No electricity reaches the town yet.', fr: 'L’électricité n’arrive pas encore en ville.', ar: 'لَا تَصِلُ الْكَهْرَبَاءُ إِلَى الْمَدِينَةِ بَعْد.' },
    light: { en: 'Light! This house has electricity.', fr: 'Lumière ! Cette maison a de l’électricité.', ar: 'نُور! وَصَلَتِ الْكَهْرَبَاءُ إِلَى هٰذَا الْبَيْت.' },
    hasLight: { en: 'There is light here already.', fr: 'Il y a déjà de la lumière ici.', ar: 'النُّورُ مُضَاءٌ هُنَا.' },
    few: { en: 'There is not enough electricity for this house yet.', fr: 'Il n’y a pas encore assez d’électricité pour cette maison.', ar: 'لَا تَكْفِي الْكَهْرَبَاءُ لِهٰذَا الْبَيْتِ بَعْد.' },
    dark: { en: 'Too little electricity: some lights go out.', fr: 'Trop peu d’électricité : des lumières s’éteignent.', ar: 'الْكَهْرَبَاءُ لَا تَكْفِي، فَتَنْطَفِئُ بَعْضُ الْأَنْوَار.' },
    tooMuch: { en: 'Light everywhere! But more is made than used.', fr: 'De la lumière partout ! Mais on produit plus qu’on n’utilise.', ar: 'النُّورُ فِي كُلِّ مَكَان! لٰكِنَّنَا نُنْتِجُ أَكْثَرَ مِمَّا نَسْتَهْلِك.' },
    match: { en: 'As much is made as used. The day can go on!', fr: 'On produit autant qu’on utilise. La journée continue !', ar: 'نُنْتِجُ بِقَدْرِ مَا نَسْتَهْلِك. لِيَسْتَمِرَّ النَّهَار!' },
    filling: { en: 'What is left over goes into the battery.', fr: 'Ce qui reste va dans la batterie.', ar: 'مَا يَبْقَى يَذْهَبُ إِلَى الْبَطَّارِيَّة.' },
    giving: { en: 'The battery gives its electricity back.', fr: 'La batterie rend son électricité.', ar: 'تُعِيدُ الْبَطَّارِيَّةُ كَهْرَبَاءَهَا.' },
    nothingLeft: { en: 'The battery is empty, and nothing is left over for it.', fr: 'La batterie est vide, et il ne reste rien pour elle.', ar: 'الْبَطَّارِيَّةُ فَارِغَة، وَلَمْ يَبْقَ لَهَا شَيْء.' },
    notYet: { en: 'First light for every house, and nothing left over.', fr: 'D’abord de la lumière partout, et rien de trop.', ar: 'أَوَّلًا النُّورُ لِكُلِّ بَيْت، دُونَ زِيَادَة.' },
    evening: { en: 'Evening! With all the lamps on, every house needs twice as much.', fr: 'C’est le soir ! Avec les lampes, chaque maison utilise deux fois plus.', ar: 'حَلَّ الْمَسَاء! مَعَ الْمَصَابِيحِ يَحْتَاجُ كُلُّ بَيْتٍ إِلَى الضِّعْف.' },
    night: { en: 'Night. Most lamps are off, and the houses need less.', fr: 'C’est la nuit. Beaucoup de lampes sont éteintes : il faut moins d’électricité.', ar: 'حَلَّ اللَّيْل. انْطَفَأَ كَثِيرٌ مِنَ الْمَصَابِيح، فَتَحْتَاجُ الْبُيُوتُ إِلَى أَقَلّ.' },
    morning: { en: 'A new day. Let’s try once more!', fr: 'Un nouveau jour. Essayons encore !', ar: 'يَوْمٌ جَدِيد. لِنُحَاوِلْ مَرَّةً أُخْرَى!' },
  }),
  tasks: defineStrings('lab-energy-tasks', {
    wind: { en: 'The wind is blowing. Can it light up the houses?', fr: 'Le vent souffle. Peut-il éclairer les maisons ?', ar: 'الرِّيحُ تَهُبّ. هَلْ تُنِيرُ الْبُيُوت؟' },
    sun: { en: 'The sun is shining. Can it light up the houses?', fr: 'Le soleil brille. Peut-il éclairer les maisons ?', ar: 'الشَّمْسُ مُشْرِقَة. هَلْ تُنِيرُ الْبُيُوت؟' },
    pair: { en: 'Four houses need sun and wind together.', fr: 'Quatre maisons ont besoin du soleil et du vent ensemble.', ar: 'أَرْبَعَةُ بُيُوتٍ تَحْتَاجُ إِلَى الشَّمْسِ وَالرِّيحِ مَعًا.' },
    mix: { en: 'Sun, wind or water? Just as much as the houses use.', fr: 'Soleil, vent ou eau ? Juste ce qu’il faut aux maisons.', ar: 'شَمْسٌ أَمْ رِيحٌ أَمْ مَاء؟ بِقَدْرِ مَا تَحْتَاجُ الْبُيُوت.' },
    clouds: { en: 'Clouds have come, and lights went out. What now?', fr: 'Les nuages sont là, et des lumières se sont éteintes. Que faire ?', ar: 'جَاءَتِ الْغُيُومُ وَانْطَفَأَتْ أَنْوَار. مَا الْعَمَل؟' },
    evening: { en: 'Light for the day, and then for the evening.', fr: 'De la lumière le jour, et puis le soir.', ar: 'النُّورُ فِي النَّهَار، ثُمَّ فِي الْمَسَاء.' },
    calm: { en: 'The wind has stopped. How does the town get light?', fr: 'Le vent est tombé. Comment éclairer la ville ?', ar: 'تَوَقَّفَتِ الرِّيح. كَيْفَ نُنِيرُ الْمَدِينَة؟' },
    store: { en: 'The evening needs a lot. What can we keep for it?', fr: 'Le soir, il en faut beaucoup. Que peut-on garder ?', ar: 'يَحْتَاجُ الْمَسَاءُ إِلَى الْكَثِير. مَاذَا نَخْزُنُ لَه؟' },
    'whole-day': { en: 'Light for a whole day: day, evening and night.', fr: 'De la lumière toute une journée : le jour, le soir et la nuit.', ar: 'النُّورُ لِيَوْمٍ كَامِل: نَهَارٌ وَمَسَاءٌ وَلَيْل.' },
  }) satisfies Record<EnergyTask, Phrase>,
  names: defineStrings('lab-energy-names', {
    solar: { en: 'Solar panels', fr: 'Panneaux solaires', ar: 'أَلْوَاحُ الشَّمْس' },
    turbine: { en: 'Wind turbine', fr: 'Éolienne', ar: 'مِرْوَحَةُ الرِّيح' },
    more: { en: 'More water through the dam', fr: 'Plus d’eau dans le barrage', ar: 'مَاءٌ أَكْثَرُ مِنَ السَّدّ' },
    less: { en: 'Less water through the dam', fr: 'Moins d’eau dans le barrage', ar: 'مَاءٌ أَقَلُّ مِنَ السَّدّ' },
    line: { en: 'Transformer', fr: 'Transformateur', ar: 'الْمُحَوِّل' },
    battery: { en: 'Battery', fr: 'Batterie', ar: 'الْبَطَّارِيَّة' },
    clock: { en: 'On to the next part of the day', fr: 'Continuer la journée', ar: 'إِلَى الْوَقْتِ التَّالِي' },
    house: { en: 'House {n}', fr: 'Maison {n}', ar: 'الْبَيْتُ {n}' },
  }),
};

const FACTS = defineStrings('lab-facts', {
  water: { en: 'The water on Earth travels round and round, again and again.', fr: 'L’eau de la Terre fait le tour, encore et encore.', ar: 'مَاءُ الْأَرْضِ يَدُورُ فِي رِحْلَتِهِ مَرَّةً بَعْدَ مَرَّة.' },
  lock: { en: 'A lock is a staircase for boats. No motor lifts them, only water.', fr: 'Une écluse est un escalier pour bateaux. Pas de moteur : c’est l’eau qui les porte.', ar: 'الْهَوِيسُ دَرَجٌ لِلْقَوَارِب، وَالْمَاءُ وَحْدَهُ يَرْفَعُهَا.' },
  energy: { en: 'Somebody makes sure every day that just enough electricity is made.', fr: 'Chaque jour, des gens veillent à produire juste assez d’électricité.', ar: 'كُلَّ يَوْمٍ يَسْهَرُ أَشْخَاصٌ عَلَى إِنْتَاجِ مَا يَكْفِي مِنَ الْكَهْرَبَاء.' },
});

export const WORDS: Record<'water' | 'lock' | 'energy', Words> = {
  water: { ...water, fact: FACTS.water },
  lock: { ...lock, fact: FACTS.lock },
  energy: { ...energy, fact: FACTS.energy },
};
