// What the others have in common, in one short sentence. The keys are `fact:value`, as in the catalogue.
import type { LocalizedText } from '@zero1/core';
import { defineStrings } from '@zero1/i18n';
import type { Figure, FigureRound, Rule } from './figures.ts';

const PICTURES: Record<string, LocalizedText> = defineStrings('odd-one-out.reason', {
  'category:animals': { en: 'These are all animals.', fr: 'Ce sont tous des animaux.', ar: 'كُلُّهَا حَيَوَانَات.' },
  'category:fruits': { en: 'These are all fruit.', fr: 'Ce sont tous des fruits.', ar: 'كُلُّهَا فَوَاكِه.' },
  'category:vegetables': { en: 'These are all vegetables.', fr: 'Ce sont tous des légumes.', ar: 'كُلُّهَا خُضَار.' },
  'category:transport': { en: 'These all take us places.', fr: 'Ce sont tous des véhicules.', ar: 'كُلُّهَا وَسَائِلُ نَقْل.' },
  'category:music': { en: 'These all make music.', fr: 'Ce sont tous des instruments de musique.', ar: 'كُلُّهَا آلَاتٌ مُوسِيقِيَّة.' },
  'category:clothes': { en: 'We can wear all of these.', fr: 'Ce sont tous des vêtements.', ar: 'كُلُّهَا مَلَابِس.' },
  'category:shapes': { en: 'These are all shapes.', fr: 'Ce sont toutes des formes.', ar: 'كُلُّهَا أَشْكَال.' },
  'category:numbers': { en: 'These are all numbers.', fr: 'Ce sont tous des nombres.', ar: 'كُلُّهَا أَعْدَاد.' },
  'category:letters': { en: 'These are all letters.', fr: 'Ce sont toutes des lettres.', ar: 'كُلُّهَا حُرُوف.' },
  'category:flags': { en: 'These are all flags.', fr: 'Ce sont tous des drapeaux.', ar: 'كُلُّهَا أَعْلَام.' },
  'category:body': { en: 'These are all parts of the body.', fr: 'Ce sont toutes des parties du corps.', ar: 'كُلُّهَا مِنْ أَجْزَاءِ الْجِسْم.' },
  'category:feelings': { en: 'These all show feelings.', fr: 'Tous montrent des émotions.', ar: 'كُلُّهَا تُظْهِرُ مَشَاعِر.' },
  'color:red': { en: 'These are all red.', fr: 'Tout cela est rouge.', ar: 'كُلُّهَا حَمْرَاء.' },
  'color:orange': { en: 'These are all orange.', fr: 'Tout cela est orange.', ar: 'كُلُّهَا بُرْتُقَالِيَّة.' },
  'color:yellow': { en: 'These are all yellow.', fr: 'Tout cela est jaune.', ar: 'كُلُّهَا صَفْرَاء.' },
  'color:green': { en: 'These are all green.', fr: 'Tout cela est vert.', ar: 'كُلُّهَا خَضْرَاء.' },
  'color:blue': { en: 'These are all blue.', fr: 'Tout cela est bleu.', ar: 'كُلُّهَا زَرْقَاء.' },
  'color:purple': { en: 'These are all purple.', fr: 'Tout cela est violet.', ar: 'كُلُّهَا بَنَفْسَجِيَّة.' },
  'color:pink': { en: 'These are all pink.', fr: 'Tout cela est rose.', ar: 'كُلُّهَا زَهْرِيَّة.' },
  'color:brown': { en: 'These are all brown.', fr: 'Tout cela est marron.', ar: 'كُلُّهَا بُنِّيَّة.' },
  'color:black': { en: 'These are all black.', fr: 'Tout cela est noir.', ar: 'كُلُّهَا سَوْدَاء.' },
  'color:white': { en: 'These are all white.', fr: 'Tout cela est blanc.', ar: 'كُلُّهَا بَيْضَاء.' },
  'color:grey': { en: 'These are all grey.', fr: 'Tout cela est gris.', ar: 'كُلُّهَا رَمَادِيَّة.' },
  'habitat:farm': { en: 'These live on the farm.', fr: 'Ces animaux vivent à la ferme.', ar: 'كُلُّهَا تَعِيشُ فِي الْمَزْرَعَة.' },
  'habitat:home': { en: 'These live at home with us.', fr: 'Ces animaux vivent à la maison.', ar: 'كُلُّهَا تَعِيشُ مَعَنَا فِي الْبَيْت.' },
  'habitat:forest': { en: 'These live in the forest.', fr: 'Ces animaux vivent dans la forêt.', ar: 'كُلُّهَا تَعِيشُ فِي الْغَابَة.' },
  'habitat:savanna': { en: 'These live in the savanna.', fr: 'Ces animaux vivent dans la savane.', ar: 'كُلُّهَا تَعِيشُ فِي السَّافَانَا.' },
  'habitat:jungle': { en: 'These live in the jungle.', fr: 'Ces animaux vivent dans la jungle.', ar: 'كُلُّهَا تَعِيشُ فِي الْأَدْغَال.' },
  'habitat:sea': { en: 'These live in the sea.', fr: 'Ces animaux vivent dans la mer.', ar: 'كُلُّهَا تَعِيشُ فِي الْبَحْر.' },
  'habitat:desert': { en: 'These live in the desert.', fr: 'Ces animaux vivent dans le désert.', ar: 'كُلُّهَا تَعِيشُ فِي الصَّحْرَاء.' },
  'habitat:polar': { en: 'These live in snow and ice.', fr: 'Ces animaux vivent dans la neige et la glace.', ar: 'كُلُّهَا تَعِيشُ بَيْنَ الثَّلْجِ وَالْجَلِيد.' },
  'habitat:garden': { en: 'These live in the garden.', fr: 'Ces animaux vivent dans le jardin.', ar: 'كُلُّهَا تَعِيشُ فِي الْحَدِيقَة.' },
  'movement:walk': { en: 'These walk on the ground.', fr: 'Ces animaux marchent sur le sol.', ar: 'كُلُّهَا تَمْشِي عَلَى الْأَرْض.' },
  'movement:swim': { en: 'These swim in the sea.', fr: 'Ces animaux nagent dans la mer.', ar: 'كُلُّهَا تَسْبَحُ فِي الْبَحْر.' },
  'movement:fly': { en: 'These can fly.', fr: 'Ces animaux savent voler.', ar: 'كُلُّهَا تَسْتَطِيعُ أَنْ تَطِير.' },
  'movement:crawl': { en: 'These crawl.', fr: 'Ces animaux rampent.', ar: 'كُلُّهَا تَزْحَف.' },
  'movement:hop': { en: 'These hop.', fr: 'Ces animaux avancent en sautant.', ar: 'كُلُّهَا تَقْفِز.' },
  'covering:fur': { en: 'These have fur.', fr: 'Ces animaux ont des poils.', ar: 'كُلُّهَا لَهَا فَرْو.' },
  'covering:feathers': { en: 'These have feathers.', fr: 'Ces animaux ont des plumes.', ar: 'كُلُّهَا لَهَا رِيش.' },
  'covering:scales': { en: 'These have scales.', fr: 'Ces animaux ont des écailles.', ar: 'كُلُّهَا لَهَا حَرَاشِف.' },
  'covering:shell': { en: 'These have a hard shell.', fr: 'Ces animaux ont une carapace ou une coquille.', ar: 'كُلُّهَا لَهَا غِطَاءٌ صُلْب.' },
  'covering:skin': { en: 'These have bare skin.', fr: 'Ces animaux ont la peau nue.', ar: 'كُلُّهَا بِلَا رِيشٍ وَلَا حَرَاشِف.' },
  'legs:0': { en: 'These have no legs.', fr: 'Ces animaux n’ont pas de pattes.', ar: 'كُلُّهَا بِلَا أَرْجُل.' },
  'legs:2': { en: 'These have two legs.', fr: 'Ces animaux ont deux pattes.', ar: 'لِكُلٍّ مِنْهَا رِجْلَان.' },
  'legs:4': { en: 'These have four legs.', fr: 'Ces animaux ont quatre pattes.', ar: 'لِكُلٍّ مِنْهَا أَرْبَعُ أَرْجُل.' },
  'legs:6': { en: 'These have six legs.', fr: 'Ces animaux ont six pattes.', ar: 'لِكُلٍّ مِنْهَا سِتُّ أَرْجُل.' },
  'legs:8': { en: 'These have eight legs.', fr: 'Ces animaux ont huit pattes.', ar: 'لِكُلٍّ مِنْهَا ثَمَانِي أَرْجُل.' },
  'life:domestic': { en: 'These live with people.', fr: 'Ces animaux vivent avec nous.', ar: 'كُلُّهَا تَعِيشُ مَعَ النَّاس.' },
  'life:wild': { en: 'These live in the wild.', fr: 'Ces animaux vivent dans la nature.', ar: 'كُلُّهَا تَعِيشُ فِي الطَّبِيعَة.' },
  'food-group:fruit': { en: 'These are all fruit.', fr: 'Ce sont tous des fruits.', ar: 'كُلُّهَا فَوَاكِه.' },
  'food-group:vegetable': { en: 'These are all vegetables.', fr: 'Ce sont tous des légumes.', ar: 'كُلُّهَا خُضَار.' },
  'food-group:dairy': { en: 'These are all dairy foods.', fr: 'Ce sont tous des produits laitiers.', ar: 'كُلُّهَا أَلْبَانٌ وَأَجْبَان.' },
  'food-group:grain': { en: 'These are bread and grains.', fr: 'C’est du pain et des céréales.', ar: 'كُلُّهَا خُبْزٌ وَحُبُوب.' },
  'food-group:sweet': { en: 'These are all sweets.', fr: 'Ce sont tous des produits sucrés.', ar: 'كُلُّهَا حَلَوِيَّات.' },
  'taste:sweet': { en: 'These all taste sweet.', fr: 'Tout cela a un goût sucré.', ar: 'كُلُّهَا طَعْمُهَا حُلْو.' },
  'taste:sour': { en: 'These all taste sour.', fr: 'Tout cela a un goût acide.', ar: 'كُلُّهَا طَعْمُهَا حَامِض.' },
  'taste:salty': { en: 'These all taste salty.', fr: 'Tout cela a un goût salé.', ar: 'كُلُّهَا طَعْمُهَا مَالِح.' },
  'travels:land': { en: 'These travel on land.', fr: 'Tout cela roule sur terre.', ar: 'كُلُّهَا تَسِيرُ عَلَى الْبَرّ.' },
  'travels:water': { en: 'These travel on water.', fr: 'Tout cela avance sur l’eau.', ar: 'كُلُّهَا تَسِيرُ عَلَى الْمَاء.' },
  'travels:air': { en: 'These fly through the air.', fr: 'Tout cela vole dans les airs.', ar: 'كُلُّهَا تَطِيرُ فِي الْجَوّ.' },
  'travels:space': { en: 'These travel through space.', fr: 'Tout cela voyage dans l’espace.', ar: 'كُلُّهَا تُسَافِرُ فِي الْفَضَاء.' },
  'wheels:0': { en: 'These have no wheels.', fr: 'Rien de cela n’a de roues.', ar: 'كُلُّهَا بِلَا عَجَلَات.' },
  'wheels:2': { en: 'These have two wheels.', fr: 'Tout cela a deux roues.', ar: 'لِكُلٍّ مِنْهَا عَجَلَتَان.' },
  'wheels:3': { en: 'These have three wheels.', fr: 'Tout cela a trois roues.', ar: 'لِكُلٍّ مِنْهَا ثَلَاثُ عَجَلَات.' },
  'wheels:4': { en: 'These have four wheels.', fr: 'Tout cela a quatre roues.', ar: 'لِكُلٍّ مِنْهَا أَرْبَعُ عَجَلَات.' },
  'wheels:many': { en: 'These have many wheels.', fr: 'Tout cela a beaucoup de roues.', ar: 'لِكُلٍّ مِنْهَا عَجَلَاتٌ كَثِيرَة.' },
  'room:bedroom': { en: 'These belong in the bedroom.', fr: 'Leur place est dans la chambre.', ar: 'مَكَانُهَا غُرْفَةُ النَّوْم.' },
  'room:kitchen': { en: 'These belong in the kitchen.', fr: 'Leur place est dans la cuisine.', ar: 'مَكَانُهَا الْمَطْبَخ.' },
  'room:bathroom': { en: 'These belong in the bathroom.', fr: 'Leur place est dans la salle de bains.', ar: 'مَكَانُهَا الْحَمَّام.' },
  'room:classroom': { en: 'These belong in the classroom.', fr: 'Leur place est dans la classe.', ar: 'مَكَانُهَا الصَّفّ.' },
  'season:winter': { en: 'These go with winter.', fr: 'Tout cela va avec l’hiver.', ar: 'كُلُّهَا لِلشِّتَاء.' },
  'season:summer': { en: 'These go with summer.', fr: 'Tout cela va avec l’été.', ar: 'كُلُّهَا لِلصَّيْف.' },
  'living:living': { en: 'These are all alive.', fr: 'Tout cela est vivant.', ar: 'كُلُّهَا كَائِنَاتٌ حَيَّة.' },
  'living:non-living': { en: 'None of these is alive.', fr: 'Rien de cela n’est vivant.', ar: 'كُلُّهَا أَشْيَاءُ غَيْرُ حَيَّة.' },
  'made:natural': { en: 'These come from nature.', fr: 'Tout cela vient de la nature.', ar: 'كُلُّهَا مِنَ الطَّبِيعَة.' },
  'made:human-made': { en: 'People made all of these.', fr: 'Tout cela est fabriqué par des humains.', ar: 'كُلُّهَا مِنْ صُنْعِ الْإِنْسَان.' },
  'power:electric': { en: 'These need electricity.', fr: 'Tout cela marche à l’électricité.', ar: 'كُلُّهَا تَعْمَلُ بِالْكَهْرَبَاء.' },
  'power:manual': { en: 'These work by hand.', fr: 'Tout cela s’utilise à la main.', ar: 'كُلُّهَا تَعْمَلُ بِالْيَد.' },
  'sides:0': { en: 'These have no straight sides.', fr: 'Ces formes n’ont pas de côtés droits.', ar: 'كُلُّهَا بِلَا أَضْلَاع.' },
  'sides:3': { en: 'These have three sides.', fr: 'Ces formes ont trois côtés.', ar: 'لِكُلٍّ مِنْهَا ثَلَاثَةُ أَضْلَاع.' },
  'sides:4': { en: 'These have four sides.', fr: 'Ces formes ont quatre côtés.', ar: 'لِكُلٍّ مِنْهَا أَرْبَعَةُ أَضْلَاع.' },
  'sides:6': { en: 'These have six sides.', fr: 'Ces formes ont six côtés.', ar: 'لِكُلٍّ مِنْهَا سِتَّةُ أَضْلَاع.' },
});

const FIGURES: Record<string, LocalizedText> = defineStrings('odd-one-out.figure', {
  'shape:circle': { en: 'These are all circles.', fr: 'Ce sont tous des cercles.', ar: 'كُلُّهَا دَوَائِر.' },
  'shape:square': { en: 'These are all squares.', fr: 'Ce sont tous des carrés.', ar: 'كُلُّهَا مُرَبَّعَات.' },
  'shape:triangle': { en: 'These are all triangles.', fr: 'Ce sont tous des triangles.', ar: 'كُلُّهَا مُثَلَّثَات.' },
  'shape:star': { en: 'These are all stars.', fr: 'Ce sont toutes des étoiles.', ar: 'كُلُّهَا نُجُوم.' },
  'shape:heart': { en: 'These are all hearts.', fr: 'Ce sont tous des cœurs.', ar: 'كُلُّهَا قُلُوب.' },
  'size:true': { en: 'These are all small.', fr: 'Ils sont tous petits.', ar: 'كُلُّهَا صَغِيرَة.' },
  'size:false': { en: 'These are all big.', fr: 'Ils sont tous grands.', ar: 'كُلُّهَا كَبِيرَة.' },
  'dots:1': { en: 'Each of these has one dot.', fr: 'Chacun a un point.', ar: 'لِكُلٍّ مِنْهَا نُقْطَةٌ وَاحِدَة.' },
  'dots:2': { en: 'Each of these has two dots.', fr: 'Chacun a deux points.', ar: 'لِكُلٍّ مِنْهَا نُقْطَتَان.' },
  'dots:3': { en: 'Each of these has three dots.', fr: 'Chacun a trois points.', ar: 'لِكُلٍّ مِنْهَا ثَلَاثُ نِقَاط.' },
  'dots:4': { en: 'Each of these has four dots.', fr: 'Chacun a quatre points.', ar: 'لِكُلٍّ مِنْهَا أَرْبَعُ نِقَاط.' },
  'dots:5': { en: 'Each of these has five dots.', fr: 'Chacun a cinq points.', ar: 'لِكُلٍّ مِنْهَا خَمْسُ نِقَاط.' },
  'dots:6': { en: 'Each of these has six dots.', fr: 'Chacun a six points.', ar: 'لِكُلٍّ مِنْهَا سِتُّ نِقَاط.' },
  'turn:right': { en: 'These swim to the right.', fr: 'Ceux-là nagent vers la droite.', ar: 'كُلُّهَا تَسْبَحُ إِلَى الْيَمِين.' },
  'turn:left': { en: 'These swim to the left.', fr: 'Ceux-là nagent vers la gauche.', ar: 'كُلُّهَا تَسْبَحُ إِلَى الْيَسَار.' },
  'turn:up': { en: 'These swim up.', fr: 'Ceux-là nagent vers le haut.', ar: 'كُلُّهَا تَسْبَحُ إِلَى الْأَعْلَى.' },
  'turn:down': { en: 'These swim down.', fr: 'Ceux-là nagent vers le bas.', ar: 'كُلُّهَا تَسْبَحُ إِلَى الْأَسْفَل.' },
  'stripes:true': { en: 'These all have stripes.', fr: 'Ils ont tous des rayures.', ar: 'كُلُّهَا مُخَطَّطَة.' },
  'stripes:false': { en: 'These have no stripes.', fr: 'Ceux-là n’ont pas de rayures.', ar: 'كُلُّهَا بِلَا خُطُوط.' },
  'even:true': { en: 'These have an even number of dots: every dot has a partner.', fr: 'Ils ont un nombre pair de points : chaque point a un partenaire.', ar: 'عَدَدُ النِّقَاطِ زَوْجِيّ: لِكُلِّ نُقْطَةٍ رَفِيقَة.' },
  'even:false': { en: 'These have an odd number of dots: one dot stays alone.', fr: 'Ils ont un nombre impair de points : un point reste seul.', ar: 'عَدَدُ النِّقَاطِ فَرْدِيّ: تَبْقَى نُقْطَةٌ وَحْدَهَا.' },
  'twin:true': { en: 'The same shape is inside and outside.', fr: 'C’est la même forme dedans et dehors.', ar: 'اَلشَّكْلُ نَفْسُهُ فِي الدَّاخِلِ وَفِي الْخَارِج.' },
  'corners:true': { en: 'These have as many dots as corners.', fr: 'Ils ont autant de points que de coins.', ar: 'عَدَدُ النِّقَاطِ يُسَاوِي عَدَدَ الزَّوَايَا.' },
  'symmetry:true': { en: 'Both wings are the same.', fr: 'Leurs deux ailes sont pareilles.', ar: 'اَلْجَنَاحَانِ مُتَشَابِهَان.' },
  'mirror:true': { en: 'These are only turned. The other one is seen in a mirror.', fr: 'Ceux-là sont seulement tournés. L’autre est vu dans un miroir.', ar: 'هٰذِهِ مُدَوَّرَةٌ فَقَطْ، وَالْمُخْتَلِفُ مَعْكُوسٌ كَمَا فِي الْمِرْآة.' },
  'ten:true': { en: 'Their dots make ten.', fr: 'Leurs points font dix.', ar: 'مَجْمُوعُ نِقَاطِهَا عَشَرَة.' },
});

/** The sentence at the end, or `undefined` when nobody has written one: then it is a secret of the teacher. */
export const pictureReason = (fact: string, value: string) => PICTURES[`${fact}:${value}`];

/** The colour that most of them have, or whatever the rule is about. */
export function figureReason({ rule, figures, odd }: FigureRound): LocalizedText {
  const one = figures[odd === 0 ? 1 : 0];
  if (rule === 'color') return PICTURES[`color:${one.color}`];
  return FIGURES[`${rule}:${valueOf(rule, one)}`];
}
function valueOf(rule: Rule, one: Figure) {
  if (one.kind === 'toy') {
    if (rule === 'shape') return one.shape;
    if (rule === 'dots') return one.dots;
    if (rule === 'even') return one.dots % 2 === 0;
  }
  if (rule === 'size' && 'isSmall' in one) return one.isSmall;
  if (rule === 'stripes' && 'isStriped' in one) return one.isStriped;
  return one.kind === 'fish' ? one.turn : true;
}

/** The first hint: where to look. */
export const QUESTIONS = defineStrings('odd-one-out.question', {
  shape: { en: 'Look at the shapes.', fr: 'Regarde les formes.', ar: 'لِنَنْظُرْ إِلَى الْأَشْكَال.' },
  color: { en: 'Look at the colours.', fr: 'Regarde les couleurs.', ar: 'لِنَنْظُرْ إِلَى الْأَلْوَان.' },
  size: { en: 'Which ones are big, and which are small?', fr: 'Lesquels sont grands ? Lesquels sont petits ?', ar: 'أَيُّهَا كَبِيرٌ وَأَيُّهَا صَغِير؟' },
  dots: { en: 'Count the dots.', fr: 'Compte les points.', ar: 'لِنَعُدَّ النِّقَاط.' },
  turn: { en: 'Which way do they swim?', fr: 'Dans quel sens nagent-ils ?', ar: 'إِلَى أَيْنَ تَسْبَح؟' },
  stripes: { en: 'Who has stripes?', fr: 'Qui a des rayures ?', ar: 'أَيُّهَا مُخَطَّط؟' },
  twin: { en: 'Look at the little shape inside.', fr: 'Regarde la petite forme à l’intérieur.', ar: 'لِنَنْظُرْ إِلَى الشَّكْلِ الصَّغِيرِ فِي الدَّاخِل.' },
  symmetry: { en: 'Compare the two wings.', fr: 'Compare les deux ailes.', ar: 'لِنُقَارِنْ بَيْنَ الْجَنَاحَيْن.' },
  even: { en: 'Does every dot have a partner?', fr: 'Est-ce que chaque point a un partenaire ?', ar: 'هَلْ لِكُلِّ نُقْطَةٍ رَفِيقَة؟' },
  corners: { en: 'Count the dots, and then the corners.', fr: 'Compte les points, puis les coins.', ar: 'لِنَعُدَّ النِّقَاطَ ثُمَّ الزَّوَايَا.' },
  mirror: { en: 'Turn them in your head.', fr: 'Fais-les tourner dans ta tête.', ar: 'لِنُدَوِّرْهَا فِي خَيَالِنَا.' },
  ten: { en: 'Count the dots on both wings together.', fr: 'Compte les points des deux ailes ensemble.', ar: 'لِنَعُدَّ نِقَاطَ الْجَنَاحَيْنِ مَعًا.' },
});
