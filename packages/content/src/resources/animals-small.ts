import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['animals-small']>(
  {
    kind: 'animal',
    category: 'animals',
    subcategory: 'small',
    attributes: { living: 'living' },
    worlds: ['letter-forest', 'science-valley'],
  },
  {
    bee: {
      words: ['bee/bees', 'abeille/abeilles', 'نَحْلَة/نَحَلَات'],
      subcategory: 'insects',
      attributes: { habitat: 'garden', legs: '6', movement: 'fly' },
      tags: ['insect', 'honey', 'hive', 'garden', 'spring'],
      related: ['honey', 'flower'],
      fact: text(
        'A bee dances to show the other bees where the flowers are.',
        "L'abeille danse pour montrer aux autres abeilles où sont les fleurs.",
        'تَرْقُصُ النَّحْلَةُ لِتَدُلَّ رَفِيقَاتِهَا عَلَى مَكَانِ الْأَزْهَار.',
      ),
    },
    butterfly: {
      words: ['butterfly/butterflies', 'papillon/papillons', 'فَرَاشَة/فَرَاشَات'],
      subcategory: 'insects',
      attributes: { life: 'wild', habitat: 'garden', legs: '6', movement: 'fly', sound: 'quiet' },
      tags: ['insect', 'wings', 'caterpillar', 'garden', 'spring'],
      related: ['flower'],
      fact: text(
        'A butterfly tastes with its feet.',
        'Le papillon goûte avec ses pattes.',
        'تَتَذَوَّقُ الْفَرَاشَةُ الطَّعَامَ بِأَرْجُلِهَا.',
      ),
    },
    ladybug: {
      words: ['ladybug/ladybugs', 'coccinelle/coccinelles', 'دُعْسُوقَة/دَعَاسِيق'],
      subcategory: 'insects',
      attributes: { color: 'red', life: 'wild', habitat: 'garden', legs: '6', sound: 'quiet' },
      tags: ['insect', 'ladybird', 'beetle', 'garden', 'spots'],
      related: ['leaf'],
      fact: text(
        'A ladybug can eat fifty tiny insects in one day.',
        'Une coccinelle peut manger cinquante petits insectes en une journée.',
        'تَسْتَطِيعُ الدُّعْسُوقَةُ أَنْ تَأْكُلَ خَمْسِينَ حَشَرَةً صَغِيرَةً فِي يَوْمٍ وَاحِد.',
      ),
    },
    snail: {
      words: ['snail/snails', 'escargot/escargots', 'حَلَزُون/حَلَازِين'],
      attributes: { life: 'wild', habitat: 'garden', covering: 'shell', legs: '0', movement: 'crawl', sound: 'quiet' },
      tags: ['shell', 'slow', 'garden'],
      related: ['leaf'],
      fact: text(
        'A snail has thousands of teeth, but they are too small to see.',
        "L'escargot a des milliers de dents, mais elles sont trop petites pour qu'on les voie.",
        'لِلْحَلَزُونِ آلَافُ الْأَسْنَانِ، لٰكِنَّهَا صَغِيرَةٌ جِدًّا فَلَا نَرَاهَا.',
      ),
    },
    frog: {
      words: ['frog/frogs', 'grenouille/grenouilles', 'ضِفْدَع/ضَفَادِع'],
      attributes: { color: 'green', life: 'wild', covering: 'skin', legs: '4', movement: 'hop' },
      tags: ['pond', 'tadpole', 'amphibian', 'jump'],
      fact: text(
        'A frog does not drink with its mouth. Water goes in through its skin.',
        "La grenouille ne boit pas avec la bouche : l'eau entre par sa peau.",
        'لَا يَشْرَبُ الضِّفْدَعُ بِفَمِهِ، بَلْ يَدْخُلُ الْمَاءُ جِسْمَهُ مِنْ جِلْدِه.',
      ),
    },
    owl: {
      words: ['owl/owls', 'hibou/hiboux', 'بُومَة/بُومَات'],
      subcategory: 'birds',
      attributes: { color: 'brown', life: 'wild', habitat: 'forest', covering: 'feathers', legs: '2', movement: 'fly' },
      tags: ['bird', 'night', 'nocturnal', 'forest'],
      related: ['moon'],
      fact: text(
        'An owl cannot move its eyes, so it turns its head until it can see behind itself.',
        "Le hibou ne peut pas bouger les yeux : il tourne la tête jusqu'à voir derrière lui.",
        'لَا تَسْتَطِيعُ الْبُومَةُ أَنْ تُحَرِّكَ عَيْنَيْهَا، فَتُدِيرُ رَأْسَهَا حَتَّى تَرَى مَا خَلْفَهَا.',
      ),
    },
    parrot: {
      words: ['parrot/parrots', 'perroquet/perroquets', 'بَبَّغَاء/بَبَّغَاوَات'],
      subcategory: 'birds',
      attributes: { habitat: 'jungle', covering: 'feathers', legs: '2', movement: 'fly' },
      tags: ['bird', 'colourful', 'talking', 'tropical', 'pet'],
      fact: text(
        'Some parrots learn more than a hundred words.',
        'Certains perroquets apprennent plus de cent mots.',
        'تَتَعَلَّمُ بَعْضُ الْبَبَّغَاوَاتِ أَكْثَرَ مِنْ مِئَةِ كَلِمَة.',
      ),
    },
  },
);
