import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['computers']>(
  { kind: 'object', category: 'technology', tags: ['computer', 'technology', 'digital', 'device'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['computer-island'] },
  {
    computer: {
      words: ['computer/computers', 'ordinateur/ordinateurs', 'حَاسُوب/حَوَاسِيب'],
      attributes: { power: 'electric' },
      tags: ['desktop', 'PC', 'screen', 'monitor'],
      worlds: ['computer-island', 'robotics-factory', 'code-planet'],
    },
    laptop: {
      words: ['laptop/laptops', 'ordinateur portable/ordinateurs portables', 'حَاسُوبٌ مَحْمُول/حَوَاسِيبُ مَحْمُولَة'],
      attributes: { power: 'electric' },
      tags: ['notebook', 'screen'],
    },
    tablet: {
      words: ['tablet/tablets', 'tablette/tablettes', 'جِهَازٌ لَوْحِيّ/أَجْهِزَةٌ لَوْحِيَّة'],
      attributes: { power: 'electric' },
      tags: ['touch screen', 'iPad', 'drawing'],
    },
    mouse: {
      words: ['mouse/mice', 'souris/souris', 'فَأْرَة/فَأْرَات'],
      attributes: { color: 'red', io: 'input' },
      tags: ['click', 'pointer', 'hardware', 'input device'],
      related: ['keyboard'],
      alt: text('computer mouse', "souris d'ordinateur", 'فَأْرَةُ حَاسُوب'),
    },
    keyboard: {
      words: ['keyboard/keyboards', 'clavier/claviers', 'لَوْحَةُ مَفَاتِيح/لَوْحَاتُ مَفَاتِيح'],
      attributes: { io: 'input' },
      tags: ['typing', 'keys', 'hardware', 'input device'],
      related: ['mouse'],
    },
    printer: {
      words: ['printer/printers', 'imprimante/imprimantes', 'طَابِعَة/طَابِعَات'],
      attributes: { io: 'output', power: 'electric' },
      tags: ['paper', 'printing', 'hardware', 'output device'],
      worlds: ['computer-island', 'robotics-factory'],
      related: ['computer'],
    },
    headphones: {
      words: ['headphones/headphones', 'casque audio/casques audio', 'سَمَّاعَةُ رَأْس/سَمَّاعَاتُ رَأْس'],
      attributes: { color: 'pink', io: 'output', sense: 'hear' },
      tags: ['headset', 'listen', 'music', 'sound', 'output device'],
      worlds: ['computer-island', 'creative-studio'],
    },
    camera: {
      words: ['camera/cameras', 'appareil photo/appareils photo', 'آلَةُ تَصْوِير/آلَاتُ تَصْوِير'],
      attributes: { io: 'input', power: 'electric' },
      tags: ['photo', 'picture', 'photography', 'input device'],
      worlds: ['computer-island', 'discovery-world'],
    },
    phone: {
      words: ['phone/phones', 'téléphone/téléphones', 'هَاتِف/هَوَاتِف'],
      attributes: { power: 'electric', sharing: 'private' },
      tags: ['telephone', 'mobile', 'smartphone', 'call'],
      worlds: ['computer-island', 'digital-heroes'],
    },
    speaker: {
      words: ['speaker/speakers', 'haut-parleur/haut-parleurs', 'مُكَبِّرُ صَوْت/مُكَبِّرَاتُ صَوْت'],
      attributes: { color: 'orange', io: 'output', power: 'electric', sense: 'hear' },
      tags: ['loudspeaker', 'music', 'sound', 'output device'],
      worlds: ['computer-island', 'creative-studio'],
    },
    'usb-key': {
      words: ['USB stick/USB sticks', 'clé USB/clés USB', 'ذَاكِرَةٌ مَحْمُولَة/ذَاكِرَاتٌ مَحْمُولَة'],
      attributes: { color: 'green' },
      tags: ['flash drive', 'memory stick', 'storage', 'save files'],
      ages: [5, 12],
      difficulty: 2,
    },
  },
);
