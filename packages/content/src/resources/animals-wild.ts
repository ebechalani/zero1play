import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

// The elephant has no colour, because next to a blue whale its grey looks blue. Bear and monkey are drawn upright, so nobody
// can say how many legs they stand on.
export default group<typeof CORE_IDS['animals-wild']>(
  {
    kind: 'animal',
    category: 'animals',
    subcategory: 'wild',
    tags: ['zoo'],
    attributes: { living: 'living' },
    worlds: ['science-valley', 'discovery-world', 'letter-forest'],
  },
  {
    lion: {
      words: ['lion/lions', 'lion/lions', 'أَسَد/أُسُود'],
      attributes: { life: 'wild', habitat: 'savanna', covering: 'fur', legs: '4', movement: 'walk', sound: 'loud' },
      tags: ['safari', 'Africa', 'big cat', 'mane', 'mammal'],
      fact: text(
        "A lion's roar can be heard eight kilometres away.",
        "Quand un lion rugit, on l'entend à huit kilomètres.",
        'يُمْكِنُنَا أَنْ نَسْمَعَ زَئِيرَ الْأَسَدِ مِنْ مَسَافَةِ ثَمَانِيَةِ كِيلُومِتْرَات.',
      ),
    },
    elephant: {
      words: ['elephant/elephants', 'éléphant/éléphants', 'فِيل/فِيَلَة'],
      attributes: { life: 'wild', habitat: 'savanna', covering: 'skin', legs: '4', movement: 'walk' },
      tags: ['safari', 'Africa', 'trunk', 'big', 'mammal'],
      fact: text(
        'Elephants greet each other with their trunks, as we do with our hands.',
        'Les éléphants se saluent avec leur trompe, comme nous avec la main.',
        'تُسَلِّمُ الْفِيَلَةُ بَعْضُهَا عَلَى بَعْضٍ بِخَرَاطِيمِهَا، كَمَا نُسَلِّمُ نَحْنُ بِأَيْدِينَا.',
      ),
    },
    giraffe: {
      words: ['giraffe/giraffes', 'girafe/girafes', 'زَرَافَة/زَرَافَات'],
      attributes: { life: 'wild', habitat: 'savanna', legs: '4', movement: 'walk' },
      tags: ['safari', 'Africa', 'tall', 'mammal'],
      fact: text(
        "A giraffe's long neck has only seven bones, just like yours.",
        "Le long cou de la girafe n'a que sept os, comme le tien.",
        'فِي رَقَبَةِ الزَّرَافَةِ سَبْعَةُ عِظَامٍ فَقَطْ، كَمَا فِي رَقَبَتِنَا.',
      ),
    },
    monkey: {
      words: ['monkey/monkeys', 'singe/singes', 'قِرْد/قُرُود'],
      attributes: { color: 'brown', life: 'wild', habitat: 'jungle', covering: 'fur' },
      tags: ['climbing', 'tropical', 'mammal'],
      related: ['banana'],
      fact: text(
        "Monkeys clean their friends' fur to show that they like them.",
        "Les singes nettoient le pelage de leurs amis pour montrer qu'ils les aiment bien.",
        'يُنَظِّفُ الْقِرْدُ فَرْوَ صَدِيقِهِ لِيُظْهِرَ لَهُ مَحَبَّتَه.',
      ),
    },
    zebra: {
      words: ['zebra/zebras', 'zèbre/zèbres', 'حِمَارٌ وَحْشِيّ/حَمِيرٌ وَحْشِيَّة'],
      attributes: { life: 'wild', habitat: 'savanna', legs: '4', movement: 'walk' },
      tags: ['safari', 'Africa', 'stripes', 'mammal'],
      fact: text(
        'No two zebras have the same stripes.',
        "Deux zèbres n'ont jamais les mêmes rayures.",
        'لِكُلِّ حِمَارٍ وَحْشِيٍّ خُطُوطٌ لَا تُشْبِهُ خُطُوطَ غَيْرِه.',
      ),
    },
    tiger: {
      words: ['tiger/tigers', 'tigre/tigres', 'نَمِر/نُمُور'],
      attributes: { life: 'wild', habitat: 'jungle', covering: 'fur', legs: '4', movement: 'walk' },
      tags: ['Asia', 'big cat', 'stripes', 'mammal'],
      fact: text(
        'A tiger has stripes on its skin too, not only on its fur.',
        'Le tigre a des rayures même sur la peau, pas seulement sur les poils.',
        'خُطُوطُ النَّمِرِ لَيْسَتْ عَلَى فَرْوِهِ فَقَطْ، بَلْ عَلَى جِلْدِهِ أَيْضًا.',
      ),
    },
    bear: {
      words: ['bear/bears', 'ours/ours', 'دُبّ/دِبَبَة'],
      attributes: { color: 'brown', life: 'wild', habitat: 'forest', covering: 'fur', movement: 'walk' },
      tags: ['cave', 'hibernation', 'mammal'],
      related: ['honey'],
      fact: text(
        'Many bears sleep through the whole winter without eating anything.',
        "Beaucoup d'ours dorment tout l'hiver sans rien manger.",
        'تَنَامُ دِبَبَةٌ كَثِيرَةٌ طَوَالَ الشِّتَاءِ مِنْ دُونِ أَنْ تَأْكُلَ شَيْئًا.',
      ),
    },
    crocodile: {
      words: ['crocodile/crocodiles', 'crocodile/crocodiles', 'تِمْسَاح/تَمَاسِيح'],
      attributes: { color: 'green', life: 'wild', covering: 'scales', legs: '4' },
      tags: ['river', 'reptile', 'Africa'],
      fact: text(
        'A mother crocodile carries her babies to the water in her mouth.',
        "La maman crocodile porte ses petits jusqu'à l'eau dans sa gueule.",
        'تَحْمِلُ أُنْثَى التِّمْسَاحِ صِغَارَهَا إِلَى الْمَاءِ فِي فَمِهَا.',
      ),
    },
    camel: {
      // Most camels work for people, so they are neither clearly wild nor clearly domestic to a child who meets one in the desert.
      words: ['camel/camels', 'dromadaire/dromadaires', 'جَمَل/جِمَال'],
      attributes: { habitat: 'desert', legs: '4', movement: 'walk' },
      tags: ['desert', 'hump', 'caravan', 'mammal'],
      fact: text(
        "A camel's hump is full of fat, not water.",
        "La bosse du dromadaire est pleine de graisse, pas d'eau.",
        'سَنَامُ الْجَمَلِ مَمْلُوءٌ بِالدُّهْنِ لَا بِالْمَاء.',
      ),
    },
    fox: {
      words: ['fox/foxes', 'renard/renards', 'ثَعْلَب/ثَعَالِب'],
      attributes: { color: 'orange', life: 'wild', habitat: 'forest', covering: 'fur', legs: '4', movement: 'walk' },
      tags: ['forest', 'clever', 'mammal'],
      fact: text(
        'A fox can hear a mouse moving under the snow.',
        'Le renard entend une souris bouger sous la neige.',
        'يَسْمَعُ الثَّعْلَبُ حَرَكَةَ الْفَأْرِ تَحْتَ الثَّلْج.',
      ),
    },
    snake: {
      words: ['snake/snakes', 'serpent/serpents', 'ثُعْبَان/ثَعَابِين'],
      attributes: { color: 'green', life: 'wild', covering: 'scales', legs: '0', movement: 'crawl' },
      tags: ['reptile', 'slither'],
      fact: text(
        'A snake smells with its tongue.',
        'Le serpent sent les odeurs avec sa langue.',
        'يَشُمُّ الثُّعْبَانُ الرَّوَائِحَ بِلِسَانِه.',
      ),
    },
    penguin: {
      words: ['penguin/penguins', 'manchot/manchots', 'بِطْرِيق/بَطَارِيق'],
      subcategory: 'birds',
      attributes: { life: 'wild', habitat: 'polar', covering: 'feathers', legs: '2' },
      tags: ['bird', 'ice', 'snow', 'cold', 'Antarctica'],
      fact: text(
        'An emperor penguin father keeps the egg warm on his feet for two months.',
        "Le papa manchot empereur garde l'œuf au chaud sur ses pattes pendant deux mois.",
        'يُدْفِئُ ذَكَرُ الْبِطْرِيقِ الْإِمْبَرَاطُورِ الْبَيْضَةَ فَوْقَ قَدَمَيْهِ مُدَّةَ شَهْرَيْن.',
      ),
    },
  },
);
