import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['backgrounds']>(
  { kind: 'background', category: 'scenes', tags: ['background', 'scene'] },
  {
    'bg-beach': {
      words: ['beach', 'plage', 'شَاطِئ'],
      tags: ['sea', 'sand', 'summer', 'palm tree', 'computer'],
      worlds: ['computer-island'],
      backdrop: { sky: '#6ABEF5' },
    },
    'bg-kingdom': {
      words: ['kingdom', 'royaume', 'مَمْلَكَة'],
      tags: ['castle', 'numbers', 'fairy tale', 'hills'],
      worlds: ['number-kingdom'],
      backdrop: { sky: '#9190F2' },
    },
    'bg-forest': {
      words: ['forest', 'forêt', 'غَابَة'],
      tags: ['trees', 'nature', 'mushrooms', 'letters'],
      worlds: ['letter-forest'],
      backdrop: { sky: '#9EDC94' },
    },
    'bg-lab': {
      words: ['laboratory', 'laboratoire', 'مُخْتَبَر'],
      tags: ['science', 'experiment', 'shapes', 'indoors'],
      worlds: ['logic-lab'],
      backdrop: { sky: '#6DD3CA' },
    },
    'bg-space': {
      words: ['space', 'espace', 'فَضَاء'],
      tags: ['planets', 'stars', 'night', 'rocket', 'moon'],
      worlds: ['code-planet'],
      backdrop: { dark: true, sky: '#141046' },
    },
    'bg-valley': {
      words: ['valley', 'vallée', 'وَادٍ'],
      tags: ['mountains', 'river', 'waterfall', 'nature'],
      worlds: ['science-valley'],
      backdrop: { sky: '#84CDF9' },
    },
    'bg-studio': {
      words: ['art studio', "atelier d'artiste", 'مَرْسَم'],
      tags: ['painting', 'colours', 'pencils', 'brushes'],
      worlds: ['creative-studio'],
      backdrop: { sky: '#F5C5DA' },
    },
    'bg-desert': {
      words: ['desert', 'désert', 'صَحْرَاء'],
      tags: ['sand', 'pyramids', 'oasis', 'hot-air balloon', 'travel'],
      worlds: ['discovery-world'],
      backdrop: { sky: '#7EC6F0' },
    },
    'bg-city': {
      words: ['city', 'ville', 'مَدِينَة'],
      tags: ['street', 'houses', 'shops', 'road', 'town'],
      worlds: ['life-city'],
      backdrop: { sky: '#7CC7F9' },
    },
    'bg-factory': {
      words: ['factory', 'usine', 'مَصْنَع'],
      tags: ['robots', 'gears', 'machines', 'indoors'],
      worlds: ['robotics-factory'],
      backdrop: { sky: '#B7CCE5' },
    },
    'bg-cyber': {
      words: ['digital city', 'ville numérique', 'مَدِينَةٌ رَقْمِيَّة'],
      tags: ['internet', 'online safety', 'night', 'network', 'shield'],
      worlds: ['digital-heroes'],
      backdrop: { dark: true, sky: '#2D2F83' },
    },
    'bg-classroom': {
      words: ['classroom', 'salle de classe', 'صَفّ'],
      tags: ['school', 'blackboard', 'books', 'indoors'],
      worlds: ['my-classroom'],
      backdrop: { sky: '#FEE8D7' },
    },
    'bg-jungle': {
      words: ['jungle', 'jungle', 'أَدْغَال'],
      tags: ['rainforest', 'trees', 'wild animals', 'tropical'],
      worlds: ['discovery-world', 'science-valley'],
      backdrop: { sky: '#8ECF97' },
    },
    'bg-underwater': {
      words: ['under the sea', 'sous la mer', 'أَعْمَاقُ الْبَحْر'],
      tags: ['ocean', 'underwater', 'fish', 'coral', 'sea animals'],
      worlds: ['discovery-world', 'science-valley'],
      backdrop: { dark: true, sky: '#1B6FC0' },
    },
    'bg-farm': {
      words: ['farm', 'ferme', 'مَزْرَعَة'],
      tags: ['barn', 'field', 'farm animals', 'countryside'],
      worlds: ['science-valley', 'number-kingdom'],
      backdrop: { sky: '#7CC7F9' },
    },
    'bg-winter': {
      words: ['winter', 'hiver', 'شِتَاء'],
      tags: ['snow', 'cold', 'ice', 'Christmas', 'polar'],
      worlds: ['science-valley'],
      backdrop: { sky: '#8AB9EE' },
    },
    'bg-easter': {
      words: ['Easter garden', 'jardin de Pâques', 'حَدِيقَةُ الْفِصْح'],
      tags: ['Easter', 'spring', 'garden', 'flowers', 'egg hunt', 'cherry tree'],
      worlds: ['number-kingdom', 'creative-studio'],
      backdrop: { sky: '#7FC6F7' },
    },
    'bg-dinosaur': {
      words: ['land of the dinosaurs', 'pays des dinosaures', 'أَرْضُ الدِّينَاصُورَات'],
      tags: ['prehistoric', 'dinosaur', 'volcano', 'ferns'],
      worlds: ['discovery-world', 'science-valley'],
      backdrop: { sky: '#FFCA91' },
    },
    'bg-games': {
      words: ['garden of games', 'jardin des jeux', 'حَدِيقَةُ الْأَلْعَاب'],
      tags: ['garden', 'board games', 'chess', 'football', 'sport', 'park', 'lawn'],
      worlds: ['game-garden'],
      backdrop: { sky: '#79CDF5' },
    },
  },
);
