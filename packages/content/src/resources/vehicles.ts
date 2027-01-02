import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['vehicles']>(
  { kind: 'object', category: 'transport', tags: ['vehicle', 'transport', 'travel'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['discovery-world'] },
  {
    car: {
      words: ['car/cars', 'voiture/voitures', 'سَيَّارَة/سَيَّارَات'],
      attributes: { color: 'blue', travels: 'land', wheels: '4', room: 'outdoors' },
      tags: ['road', 'drive', 'automobile'],
      worlds: ['discovery-world', 'life-city', 'letter-forest'],
      fact: text(
        'If a car could drive straight up into the sky, it would reach space in about an hour.',
        "Si une voiture pouvait rouler tout droit vers le ciel, elle arriverait dans l'espace en une heure environ.",
        'لَوِ اسْتَطَاعَتْ سَيَّارَةٌ أَنْ تَصْعَدَ مُبَاشَرَةً نَحْوَ السَّمَاءِ، لَوَصَلَتْ إِلَى الْفَضَاءِ فِي سَاعَةٍ تَقْرِيبًا.',
      ),
    },
    bus: {
      words: ['bus/buses', 'bus/bus', 'حَافِلَة/حَافِلَات'],
      attributes: { color: 'yellow', travels: 'land', wheels: '4', room: 'outdoors' },
      tags: ['school bus', 'road', 'passengers'],
      worlds: ['discovery-world', 'life-city'],
      fact: text(
        'Some city buses can kneel: they lean down so that everybody can get on easily.',
        "Certains bus savent s'agenouiller : ils se penchent pour que tout le monde monte facilement.",
        'بَعْضُ الْحَافِلَاتِ تَنْحَنِي نَحْوَ الرَّصِيفِ لِكَيْ يَصْعَدَ الْجَمِيعُ بِسُهُولَة.',
      ),
    },
    bicycle: {
      words: ['bicycle/bicycles', 'vélo/vélos', 'دَرَّاجَة/دَرَّاجَات'],
      attributes: { color: 'pink', travels: 'land', wheels: '2', power: 'manual', room: 'outdoors', sound: 'quiet' },
      tags: ['bike', 'cycling', 'sport', 'road'],
      worlds: ['discovery-world', 'life-city', 'robotics-factory'],
      related: ['helmet'],
      fact: text(
        'The very first bicycles had no pedals: people pushed themselves along with their feet.',
        "Les tout premiers vélos n'avaient pas de pédales : on avançait en poussant avec les pieds.",
        'لَمْ تَكُنْ لِلدَّرَّاجَاتِ الْأُولَى دَوَّاسَاتٌ، بَلْ كَانَ رَاكِبُهَا يَدْفَعُ الْأَرْضَ بِقَدَمَيْه.',
      ),
    },
    train: {
      words: ['train/trains', 'train/trains', 'قِطَار/قِطَارَات'],
      attributes: { travels: 'land', wheels: 'many', sound: 'loud', room: 'outdoors' },
      tags: ['railway', 'rails', 'station'],
      fact: text(
        'The fastest trains in the world float a little above their track, held up by magnets.',
        'Les trains les plus rapides du monde flottent un peu au-dessus de leur voie grâce à des aimants.',
        'أَسْرَعُ الْقِطَارَاتِ فِي الْعَالَمِ تَطْفُو قَلِيلًا فَوْقَ سِكَّتِهَا بِقُوَّةِ الْمِغْنَاطِيس.',
      ),
    },
    airplane: {
      words: ['airplane/airplanes', 'avion/avions', 'طَائِرَة/طَائِرَات'],
      attributes: { travels: 'air', sound: 'loud' },
      tags: ['plane', 'aeroplane', 'airport', 'flying'],
      fact: text(
        'The first airplane flight lasted only twelve seconds.',
        "Le premier vol en avion n'a duré que douze secondes.",
        'لَمْ تَدُمِ الرِّحْلَةُ الْأُولَى بِالطَّائِرَةِ إِلَّا اثْنَتَيْ عَشْرَةَ ثَانِيَة.',
      ),
    },
    boat: {
      words: ['boat/boats', 'bateau/bateaux', 'قَارِب/قَوَارِب'],
      attributes: { travels: 'water', wheels: '0' },
      tags: ['ship', 'sea', 'sailing'],
      fact: text(
        'Even a boat made of heavy metal floats, because there is so much air inside it.',
        "Même un bateau en métal très lourd flotte, parce qu'il est rempli d'air.",
        'حَتَّى الْقَارِبُ الْمَصْنُوعُ مِنْ مَعْدِنٍ ثَقِيلٍ يَطْفُو، لِأَنَّهُ مَمْلُوءٌ بِالْهَوَاء.',
      ),
    },
    submarine: {
      words: ['submarine/submarines', 'sous-marin/sous-marins', 'غَوَّاصَة/غَوَّاصَات'],
      attributes: { color: 'yellow', travels: 'water', wheels: '0' },
      tags: ['sea', 'underwater', 'diving'],
      fact: text(
        'To dive, a submarine lets water into its tanks. To come up again, it blows the water out with air.',
        "Pour plonger, un sous-marin remplit ses réservoirs d'eau. Pour remonter, il chasse l'eau avec de l'air.",
        'تَمْلَأُ الْغَوَّاصَةُ خَزَّانَاتِهَا بِالْمَاءِ لِتَغُوصَ، وَتُخْرِجُهُ مِنْهَا لِتَصْعَد.',
      ),
    },
    rocket: {
      words: ['rocket/rockets', 'fusée/fusées', 'صَارُوخ/صَوَارِيخ'],
      attributes: { travels: 'space', wheels: '0', sound: 'loud' },
      tags: ['space', 'spaceship', 'launch', 'astronaut'],
      worlds: ['code-planet', 'science-valley', 'number-kingdom', 'discovery-world'],
      related: ['planet'],
      fact: text(
        'A rocket carries astronauts into space in only a few minutes.',
        "Une fusée emmène les astronautes dans l'espace en quelques minutes seulement.",
        'يَنْقُلُ الصَّارُوخُ رُوَّادَ الْفَضَاءِ مِنَ الْأَرْضِ إِلَى الْفَضَاءِ فِي دَقَائِقَ قَلِيلَة.',
      ),
    },
    helicopter: {
      words: ['helicopter/helicopters', 'hélicoptère/hélicoptères', 'مِرْوَحِيَّة/مِرْوَحِيَّات'],
      attributes: { color: 'purple', travels: 'air', wheels: '0', sound: 'loud' },
      tags: ['flying', 'rotor', 'rescue'],
      fact: text(
        'A helicopter can stay still in the air, and it can even fly backwards.',
        "Un hélicoptère peut rester immobile dans l'air et même voler en marche arrière.",
        'تَسْتَطِيعُ الْمِرْوَحِيَّةُ أَنْ تَقِفَ فِي الْهَوَاءِ وَأَنْ تَطِيرَ إِلَى الْخَلْفِ أَيْضًا.',
      ),
    },
    truck: {
      words: ['truck/trucks', 'camion/camions', 'شَاحِنَة/شَاحِنَات'],
      attributes: { color: 'orange', travels: 'land', wheels: '4', room: 'outdoors' },
      tags: ['lorry', 'dump truck', 'road', 'load'],
      fact: text(
        'The wheels of the biggest trucks are taller than two grown-ups standing on top of each other.',
        "Les roues des plus gros camions sont plus hautes que deux adultes debout l'un sur l'autre.",
        'عَجَلَاتُ أَكْبَرِ الشَّاحِنَاتِ أَعْلَى مِنْ رَجُلَيْنِ يَقِفُ أَحَدُهُمَا فَوْقَ الْآخَر.',
      ),
    },
    ambulance: {
      words: ['ambulance/ambulances', 'ambulance/ambulances', 'سَيَّارَةُ إِسْعَاف/سَيَّارَاتُ إِسْعَاف'],
      attributes: { color: 'white', travels: 'land', wheels: '4', sound: 'loud', room: 'outdoors' },
      tags: ['emergency', 'hospital', 'doctor', 'siren', 'road'],
      worlds: ['life-city', 'discovery-world'],
      related: ['bandage'],
      fact: text(
        'On many ambulances the word ambulance is written back to front, so that drivers can read it in their mirror.',
        "Sur beaucoup d'ambulances, le mot ambulance est écrit à l'envers pour que les conducteurs le lisent dans leur rétroviseur.",
        'عَلَى كَثِيرٍ مِنْ سَيَّارَاتِ الْإِسْعَافِ تُكْتَبُ كَلِمَةُ الْإِسْعَافِ بِالْمَقْلُوبِ، لِيَقْرَأَهَا السَّائِقُونَ فِي الْمِرْآة.',
      ),
    },
    'fire-truck': {
      words: ['fire truck/fire trucks', 'camion de pompiers/camions de pompiers', 'سَيَّارَةُ إِطْفَاء/سَيَّارَاتُ إِطْفَاء'],
      attributes: { color: 'red', travels: 'land', wheels: '4', sound: 'loud', room: 'outdoors' },
      tags: ['fire engine', 'firefighter', 'emergency', 'siren', 'ladder', 'road'],
      worlds: ['life-city', 'discovery-world'],
      fact: text(
        'Long ago, fire trucks had no motor: galloping horses pulled them to the fire.',
        "Autrefois, les camions de pompiers n'avaient pas de moteur : des chevaux les tiraient au galop.",
        'قَدِيمًا لَمْ يَكُنْ لِسَيَّارَاتِ الْإِطْفَاءِ مُحَرِّكٌ، بَلْ كَانَتِ الْخُيُولُ تَجُرُّهَا رَاكِضَةً إِلَى الْحَرِيق.',
      ),
    },
    tractor: {
      words: ['tractor/tractors', 'tracteur/tracteurs', 'جَرَّار/جَرَّارَات'],
      attributes: { color: 'green', travels: 'land', wheels: '4', room: 'outdoors' },
      tags: ['farm', 'field', 'farmer'],
      worlds: ['discovery-world', 'code-planet'],
      fact: text(
        'A big tractor is as strong as a hundred horses.',
        'Un gros tracteur est aussi fort que cent chevaux.',
        'قُوَّةُ الْجَرَّارِ الْكَبِيرِ تُسَاوِي قُوَّةَ مِئَةِ حِصَان.',
      ),
    },
  },
);
