import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

const FARM = { life: 'domestic', habitat: 'farm' } as const;
const HOME = { life: 'domestic', habitat: 'home' } as const;

// Left open on purpose, because a sorting game must not have two right answers: the covering of cow, horse, sheep, goat and
// donkey (hair, wool or fur?), the home of duck and rabbit, which live in the wild as well, and the colour of rabbit, donkey
// and dog, which are drawn in lilac, blue-grey and two browns.
export default group<typeof CORE_IDS['animals-farm']>(
  {
    kind: 'animal',
    category: 'animals',
    subcategory: 'farm',
    tags: ['farm'],
    attributes: { living: 'living' },
    worlds: ['science-valley', 'letter-forest'],
  },
  {
    cow: {
      words: ['cow/cows', 'vache/vaches', 'بَقَرَة/بَقَرَات'],
      attributes: { ...FARM, legs: '4', movement: 'walk' },
      tags: ['cattle', 'milk', 'mammal'],
      related: ['milk'],
      fact: text(
        "A cow's stomach has four parts. Yours has only one.",
        "L'estomac de la vache a quatre poches. Le tien n'en a qu'une.",
        'فِي مَعِدَةِ الْبَقَرَةِ أَرْبَعَةُ أَقْسَامٍ، أَمَّا مَعِدَتُنَا فَفِيهَا قِسْمٌ وَاحِد.',
      ),
    },
    horse: {
      words: ['horse/horses', 'cheval/chevaux', 'حِصَان/أَحْصِنَة'],
      attributes: { ...FARM, color: 'brown', legs: '4', movement: 'walk' },
      tags: ['riding', 'stable', 'mammal'],
      fact: text(
        'Horses can sleep standing up.',
        'Les chevaux peuvent dormir debout.',
        'تَسْتَطِيعُ الْأَحْصِنَةُ أَنْ تَنَامَ وَهِيَ وَاقِفَة.',
      ),
    },
    sheep: {
      words: ['sheep/sheep', 'mouton/moutons', 'خَرُوف/خِرَاف'],
      attributes: { ...FARM, legs: '4', movement: 'walk' },
      tags: ['wool', 'lamb', 'mammal'],
      fact: text(
        'A sheep can remember the faces of other sheep for two years.',
        'Un mouton peut se souvenir du visage des autres moutons pendant deux ans.',
        'يَتَذَكَّرُ الْخَرُوفُ وُجُوهَ الْخِرَافِ الْأُخْرَى مُدَّةَ سَنَتَيْن.',
      ),
    },
    hen: {
      words: ['hen/hens', 'poule/poules', 'دَجَاجَة/دَجَاجَات'],
      attributes: { ...FARM, covering: 'feathers', legs: '2', movement: 'walk' },
      tags: ['chicken', 'egg', 'bird', 'poultry', 'life cycle'],
      related: ['egg', 'chick'],
      fact: text(
        'A hen turns her eggs many times a day, so that they stay warm all around.',
        'La poule retourne ses œufs plusieurs fois par jour pour les garder au chaud de tous les côtés.',
        'تُقَلِّبُ الدَّجَاجَةُ بَيْضَهَا مَرَّاتٍ كَثِيرَةً فِي الْيَوْمِ، لِيَبْقَى دَافِئًا مِنْ كُلِّ الْجِهَات.',
      ),
    },
    chick: {
      words: ['chick/chicks', 'poussin/poussins', 'صُوص/صِيصَان'],
      attributes: { ...FARM, color: 'yellow', covering: 'feathers', legs: '2', movement: 'walk' },
      tags: ['baby animal', 'chicken', 'bird', 'spring', 'life cycle'],
      related: ['hen', 'egg'],
      fact: text(
        'A chick already chirps inside its egg, before it hatches.',
        "Le poussin pépie déjà dans son œuf, avant même d'en sortir.",
        'يُزَقْزِقُ الصُّوصُ دَاخِلَ الْبَيْضَةِ قَبْلَ أَنْ يَخْرُجَ مِنْهَا.',
      ),
    },
    duck: {
      words: ['duck/ducks', 'canard/canards', 'بَطَّة/بَطَّات'],
      attributes: { covering: 'feathers', legs: '2' },
      tags: ['pond', 'bird', 'poultry'],
      fact: text(
        "Water rolls off a duck's feathers, so the duck stays dry even when it swims.",
        "L'eau glisse sur les plumes du canard : il reste au sec même quand il nage.",
        'يَنْزَلِقُ الْمَاءُ عَنْ رِيشِ الْبَطَّةِ، فَتَبْقَى جَافَّةً حَتَّى وَهِيَ تَسْبَح.',
      ),
    },
    goat: {
      words: ['goat/goats', 'chèvre/chèvres', 'عَنْزَة/عَنَزَات'],
      attributes: { ...FARM, legs: '4', movement: 'walk' },
      tags: ['horns', 'mountain', 'milk', 'mammal'],
      fact: text(
        'In Morocco, goats climb trees to eat the fruit.',
        'Au Maroc, des chèvres grimpent dans les arbres pour manger les fruits.',
        'فِي الْمَغْرِبِ تَتَسَلَّقُ الْعَنَزَاتُ الْأَشْجَارَ لِتَأْكُلَ ثِمَارَهَا.',
      ),
    },
    rabbit: {
      words: ['rabbit/rabbits', 'lapin/lapins', 'أَرْنَب/أَرَانِب'],
      attributes: { covering: 'fur', legs: '4', movement: 'hop', sound: 'quiet' },
      tags: ['bunny', 'pet', 'mammal'],
      related: ['carrot'],
      fact: text(
        "A rabbit's teeth never stop growing.",
        'Les dents du lapin poussent toute sa vie.',
        'أَسْنَانُ الْأَرْنَبِ لَا تَتَوَقَّفُ أَبَدًا عَنِ النُّمُوّ.',
      ),
    },
    donkey: {
      words: ['donkey/donkeys', 'âne/ânes', 'حِمَار/حَمِير'],
      attributes: { ...FARM, legs: '4', movement: 'walk', sound: 'loud' },
      tags: ['stable', 'mammal'],
      fact: text(
        "A donkey's call can be heard three kilometres away.",
        "Quand un âne brait, on l'entend à trois kilomètres.",
        'يُمْكِنُنَا أَنْ نَسْمَعَ نَهِيقَ الْحِمَارِ مِنْ مَسَافَةِ ثَلَاثَةِ كِيلُومِتْرَات.',
      ),
    },
    dog: {
      words: ['dog/dogs', 'chien/chiens', 'كَلْب/كِلَاب'],
      subcategory: 'pets',
      attributes: { ...HOME, covering: 'fur', legs: '4', movement: 'walk' },
      tags: ['pet', 'puppy', 'mammal'],
      fact: text(
        "Every dog's nose is different, just like our fingerprints.",
        'Chaque truffe de chien est unique, comme nos empreintes digitales.',
        'أَنْفُ كُلِّ كَلْبٍ مُخْتَلِفٌ عَنْ غَيْرِهِ، كَبَصَمَاتِ أَصَابِعِنَا.',
      ),
    },
    cat: {
      words: ['cat/cats', 'chat/chats', 'قِطَّة/قِطَط'],
      subcategory: 'pets',
      attributes: { ...HOME, color: 'orange', covering: 'fur', legs: '4', movement: 'walk' },
      tags: ['pet', 'kitten', 'mammal'],
      fact: text(
        'A cat spends more than half of its life asleep.',
        'Un chat passe plus de la moitié de sa vie à dormir.',
        'تَقْضِي الْقِطَّةُ أَكْثَرَ مِنْ نِصْفِ حَيَاتِهَا فِي النَّوْم.',
      ),
    },
  },
);
