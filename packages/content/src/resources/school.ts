import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['school']>(
  { kind: 'object', category: 'school', tags: ['school', 'classroom'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['life-city'] },
  {
    book: {
      words: ['book/books', 'livre/livres', 'كِتَاب/كُتُب'],
      attributes: { room: 'classroom', sharing: 'ok', sound: 'quiet' },
      tags: ['reading', 'story', 'library'],
      worlds: ['letter-forest', 'life-city'],
    },
    pencil: {
      words: ['pencil/pencils', 'crayon/crayons', 'قَلَمُ رَصَاص/أَقْلَامُ رَصَاص'],
      attributes: { color: 'yellow', room: 'classroom', power: 'manual', sound: 'quiet' },
      tags: ['writing', 'drawing', 'stationery'],
      worlds: ['creative-studio', 'letter-forest', 'life-city'],
    },
    backpack: {
      words: ['backpack/backpacks', 'sac à dos/sacs à dos', 'حَقِيبَةُ ظَهْر/حَقَائِبُ ظَهْر'],
      tags: ['school bag', 'bag', 'schoolbag'],
    },
    scissors: {
      words: ['scissors/scissors', 'ciseaux/ciseaux', 'مِقَصّ/مِقَصَّات'],
      attributes: { color: 'purple', power: 'manual' },
      tags: ['cutting', 'craft', 'paper', 'stationery', 'tool'],
      worlds: ['creative-studio', 'robotics-factory'],
    },
    ruler: {
      words: ['ruler/rulers', 'règle/règles', 'مِسْطَرَة/مَسَاطِر'],
      attributes: { color: 'green', room: 'classroom' },
      tags: ['measuring', 'length', 'mathematics', 'stationery'],
      worlds: ['number-kingdom', 'life-city'],
    },
    crayons: {
      words: ['crayons/crayons', 'craies de cire/craies de cire', 'أَقْلَامُ تَلْوِين/أَقْلَامُ تَلْوِين'],
      attributes: { room: 'classroom', power: 'manual' },
      tags: ['wax crayons', 'colouring', 'drawing', 'colours', 'art', 'stationery'],
      worlds: ['creative-studio'],
    },
    globe: {
      words: ['globe/globes', 'globe terrestre/globes terrestres', 'مُجَسَّمُ الْكُرَةِ الْأَرْضِيَّة/مُجَسَّمَاتُ الْكُرَةِ الْأَرْضِيَّة'],
      attributes: { room: 'classroom' },
      tags: ['geography', 'world', 'countries', 'map'],
      worlds: ['discovery-world'],
      related: ['earth'],
      difficulty: 2,
    },
    'desk-bell': {
      words: ['bell/bells', 'sonnette/sonnettes', 'جَرَس/أَجْرَاس'],
      attributes: { sense: 'hear' },
      tags: ['desk bell', 'ring', 'sound', 'reception'],
      worlds: ['creative-studio'],
    },
  },
);
