import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['science']>(
  { kind: 'object', category: 'science', tags: ['science'], ages: [4, 12], worlds: ['science-valley'] },
  {
    microscope: {
      words: ['microscope/microscopes', 'microscope/microscopes', 'مِجْهَر/مَجَاهِر'],
      attributes: { color: 'blue', living: 'non-living', made: 'human-made' },
      tags: ['lab', 'laboratory', 'scientist', 'tool'],
      worlds: ['science-valley', 'logic-lab'],
      related: ['magnifier'],
      difficulty: 2,
      fact: text(
        'Under a microscope, one drop of pond water is full of tiny living things.',
        "Au microscope, une goutte d'eau de mare est pleine de minuscules êtres vivants.",
        'تَحْتَ الْمِجْهَرِ نَرَى كَائِنَاتٍ صَغِيرَةً جِدًّا تَعِيشُ فِي قَطْرَةِ مَاء.',
      ),
    },
    flask: {
      words: ['flask/flasks', 'fiole/fioles', 'دَوْرَق/دَوَارِق'],
      attributes: { living: 'non-living', made: 'human-made' },
      tags: ['lab', 'laboratory', 'scientist', 'chemistry', 'experiment'],
      worlds: ['science-valley', 'logic-lab'],
      difficulty: 2,
      fact: text(
        'A flask has a narrow neck, so nothing splashes out when you swirl it.',
        'La fiole a un col étroit pour que rien ne déborde quand on la remue.',
        'عُنُقُ الدَّوْرَقِ ضَيِّقٌ، فَلَا يَنْسَكِبُ السَّائِلُ حِينَ نُحَرِّكُه.',
      ),
    },
    magnifier: {
      words: ['magnifying glass/magnifying glasses', 'loupe/loupes', 'عَدَسَةٌ مُكَبِّرَة/عَدَسَاتٌ مُكَبِّرَة'],
      attributes: { living: 'non-living', made: 'human-made', power: 'manual' },
      tags: ['lab', 'tool', 'detective', 'explorer'],
      worlds: ['science-valley', 'logic-lab', 'discovery-world'],
      related: ['microscope'],
      fact: text(
        'A drop of water works like a magnifying glass. Try it on a leaf!',
        "Une goutte d'eau grossit les choses comme une loupe. Essaie sur une feuille !",
        'قَطْرَةُ الْمَاءِ تُكَبِّرُ الْأَشْيَاءَ مِثْلَ الْعَدَسَة. لِنُجَرِّبْ ذٰلِكَ عَلَى وَرَقَةِ شَجَر!',
      ),
    },
    telescope: {
      words: ['telescope/telescopes', 'télescope/télescopes', 'تِلِسْكُوب/تِلِسْكُوبَات'],
      attributes: { living: 'non-living', made: 'human-made' },
      tags: ['space', 'stars', 'tool', 'astronomy', 'night sky'],
      worlds: ['science-valley', 'code-planet', 'logic-lab'],
      related: ['star', 'planet', 'moon'],
      difficulty: 2,
      fact: text(
        'With a telescope you can see mountains and deep holes on the Moon.',
        'Avec un télescope, on voit des montagnes et de grands trous sur la Lune.',
        'بِالتِّلِسْكُوبِ نَرَى عَلَى الْقَمَرِ جِبَالًا وَحُفَرًا عَمِيقَة.',
      ),
    },
    thermometer: {
      words: ['thermometer/thermometers', 'thermomètre/thermomètres', 'مِيزَانُ حَرَارَة/مَوَازِينُ حَرَارَة'],
      attributes: { living: 'non-living', made: 'human-made' },
      tags: ['lab', 'temperature', 'weather', 'hot', 'cold', 'tool', 'measuring'],
      difficulty: 2,
      fact: text(
        'Warm things need more room. That is why the red line in a thermometer climbs.',
        "Ce qui est chaud prend plus de place : c'est pourquoi la ligne rouge du thermomètre monte.",
        'يَتَمَدَّدُ السَّائِلُ حِينَ يَسْخُنُ، لِذٰلِكَ يَرْتَفِعُ الْخَطُّ الْأَحْمَرُ فِي مِيزَانِ الْحَرَارَة.',
      ),
    },
    earth: {
      words: ['Earth', 'Terre', 'كَوْكَبُ الْأَرْض'],
      category: 'space',
      attributes: { made: 'natural' },
      tags: ['space', 'planet', 'world', 'geography', 'solar system'],
      worlds: ['science-valley', 'code-planet', 'discovery-world'],
      related: ['moon'],
      fact: text(
        'The Earth races around the Sun a hundred times faster than an airplane.',
        "La Terre file autour du Soleil cent fois plus vite qu'un avion.",
        'تَدُورُ الْأَرْضُ حَوْلَ الشَّمْسِ بِسُرْعَةٍ تَفُوقُ سُرْعَةَ الطَّائِرَةِ مِئَةَ مَرَّة.',
      ),
    },
    planet: {
      words: ['planet/planets', 'planète/planètes', 'كَوْكَب/كَوَاكِب'],
      category: 'space',
      attributes: { living: 'non-living', made: 'natural' },
      tags: ['space', 'Saturn', 'rings', 'solar system', 'astronomy'],
      worlds: ['science-valley', 'code-planet', 'number-kingdom'],
      related: ['rocket', 'telescope'],
      fact: text(
        'The rings around the planet Saturn are made of pieces of ice and stone.',
        'Les anneaux de la planète Saturne sont faits de morceaux de glace et de pierre.',
        'حَلَقَاتُ كَوْكَبِ زُحَلَ مُكَوَّنَةٌ مِنْ قِطَعٍ مِنَ الْجَلِيدِ وَالْحِجَارَة.',
      ),
    },
    fossil: {
      words: ['fossil/fossils', 'fossile/fossiles', 'أُحْفُورَة/أَحَافِير'],
      attributes: { made: 'natural' },
      tags: ['dinosaur', 'stone', 'history', 'ammonite', 'museum'],
      worlds: ['science-valley', 'discovery-world'],
      difficulty: 2,
      fact: text(
        'In the mountains of Lebanon you can find fish that turned to stone long ago.',
        'Dans les montagnes du Liban, on trouve des poissons changés en pierre il y a très longtemps.',
        'فِي جِبَالِ لُبْنَانَ نَجِدُ أَسْمَاكًا تَحَوَّلَتْ إِلَى حَجَرٍ مُنْذُ زَمَنٍ بَعِيد.',
      ),
    },
  },
);
