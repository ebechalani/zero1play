import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

// No number of legs for octopus (arms), turtle (flippers) and crab (eight or ten, depending on how you count its claws).
export default group<typeof CORE_IDS['animals-sea']>(
  {
    kind: 'animal',
    category: 'animals',
    subcategory: 'sea',
    tags: ['sea', 'ocean', 'underwater'],
    attributes: { habitat: 'sea', living: 'living' },
    worlds: ['science-valley', 'discovery-world'],
  },
  {
    fish: {
      words: ['fish/fish', 'poisson/poissons', 'سَمَكَة/سَمَكَات'],
      attributes: { covering: 'scales', legs: '0', movement: 'swim', sound: 'quiet' },
      tags: ['fins', 'aquarium'],
      worlds: ['science-valley', 'discovery-world', 'letter-forest'],
      fact: text(
        'Most fish sleep with their eyes open, because they have no eyelids.',
        "Presque tous les poissons dorment les yeux ouverts, car ils n'ont pas de paupières.",
        'يَنَامُ مُعْظَمُ الْأَسْمَاكِ وَعُيُونُهَا مَفْتُوحَةٌ، لِأَنَّهَا بِلَا جُفُون.',
      ),
    },
    whale: {
      words: ['whale/whales', 'baleine/baleines', 'حُوت/حِيتَان'],
      attributes: { color: 'blue', life: 'wild', covering: 'skin', legs: '0', movement: 'swim' },
      tags: ['big', 'mammal'],
      fact: text(
        'The blue whale is the biggest animal in the world, bigger even than the dinosaurs.',
        'La baleine bleue est le plus grand animal du monde, plus grande même que les dinosaures.',
        'الْحُوتُ الْأَزْرَقُ أَكْبَرُ حَيَوَانٍ فِي الْعَالَمِ، وَهُوَ أَكْبَرُ حَتَّى مِنَ الدِّينَاصُورَات.',
      ),
    },
    octopus: {
      words: ['octopus/octopuses', 'pieuvre/pieuvres', 'أُخْطُبُوط/أُخْطُبُوطَات'],
      attributes: { color: 'purple', life: 'wild', covering: 'skin', movement: 'swim', sound: 'quiet' },
      tags: ['tentacles'],
      fact: text(
        'An octopus has three hearts, and its blood is blue.',
        'La pieuvre a trois cœurs, et son sang est bleu.',
        'لِلْأُخْطُبُوطِ ثَلَاثَةُ قُلُوبٍ، وَلَوْنُ دَمِهِ أَزْرَق.',
      ),
    },
    turtle: {
      words: ['turtle/turtles', 'tortue/tortues', 'سُلَحْفَاة/سَلَاحِف'],
      attributes: { covering: 'shell', sound: 'quiet' },
      tags: ['reptile', 'shell', 'slow', 'beach'],
      fact: text(
        'A sea turtle comes back to the beach where she was born to lay her eggs.',
        'La tortue de mer revient pondre ses œufs sur la plage où elle est née.',
        'تَعُودُ السُّلَحْفَاةُ الْبَحْرِيَّةُ إِلَى الشَّاطِئِ الَّذِي وُلِدَتْ عَلَيْهِ لِتَضَعَ بَيْضَهَا.',
      ),
    },
    crab: {
      words: ['crab/crabs', 'crabe/crabes', 'سَلْطَعُون/سَلْطَعُونَات'],
      attributes: { color: 'red', life: 'wild', covering: 'shell', sound: 'quiet' },
      tags: ['beach', 'claws'],
      fact: text(
        'When a crab loses a leg, it can grow a new one.',
        'Quand un crabe perd une patte, une nouvelle peut repousser.',
        'إِذَا فَقَدَ السَّلْطَعُونُ إِحْدَى أَرْجُلِهِ، نَمَتْ لَهُ رِجْلٌ جَدِيدَة.',
      ),
    },
    dolphin: {
      words: ['dolphin/dolphins', 'dauphin/dauphins', 'دُلْفِين/دَلَافِين'],
      attributes: { color: 'blue', life: 'wild', covering: 'skin', legs: '0', movement: 'swim' },
      tags: ['jump', 'clever', 'mammal'],
      fact: text(
        'Every dolphin has its own whistle, and its friends know it like a name.',
        'Chaque dauphin a son propre sifflement, qui lui sert de prénom.',
        'لِكُلِّ دُلْفِينٍ صَفِيرٌ خَاصٌّ بِهِ، كَأَنَّهُ اسْمُه.',
      ),
    },
  },
);
