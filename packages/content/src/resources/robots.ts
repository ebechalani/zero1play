import type { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['robots']>(
  { kind: 'object', category: 'robotics', tags: ['robotics', 'robot', 'engineering'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['robotics-factory'] },
  {
    robot: {
      words: ['robot/robots', 'robot/robots', 'رُوبُوت/رُوبُوتَات'],
      attributes: { power: 'electric' },
      tags: ['machine', 'coding'],
      worlds: ['robotics-factory', 'code-planet'],
      related: ['battery'],
    },
    gear: {
      words: ['gear/gears', 'roue dentée/roues dentées', 'مُسَنَّن/مُسَنَّنَات'],
      tags: ['cog', 'cogwheel', 'machine part', 'mechanics'],
      difficulty: 2,
    },
    battery: {
      words: ['battery/batteries', 'pile/piles', 'بَطَّارِيَّة/بَطَّارِيَّات'],
      tags: ['energy', 'electricity', 'power'],
      worlds: ['robotics-factory', 'code-planet'],
      related: ['robot'],
    },
    motor: {
      words: ['motor/motors', 'moteur/moteurs', 'مُحَرِّك/مُحَرِّكَات'],
      attributes: { io: 'output', power: 'electric' },
      tags: ['engine', 'movement', 'electricity', 'machine part'],
      difficulty: 2,
    },
    wheel: {
      words: ['wheel/wheels', 'roue/roues', 'عَجَلَة/عَجَلَات'],
      tags: ['tyre', 'rolling', 'car', 'machine part'],
    },
    sensor: {
      words: ['sensor/sensors', 'capteur/capteurs', 'مُسْتَشْعِر/مُسْتَشْعِرَات'],
      attributes: { io: 'input', power: 'electric' },
      tags: ['distance', 'measuring', 'electronics', 'input device'],
      ages: [5, 12],
      difficulty: 3,
      alt: text('distance sensor of a robot', "capteur de distance d'un robot", 'مُسْتَشْعِرُ مَسَافَةٍ لِلرُّوبُوت'),
    },
    'light-bulb': {
      words: ['light bulb/light bulbs', 'ampoule/ampoules', 'مِصْبَاحٌ كَهْرَبَائِيّ/مَصَابِيحُ كَهْرَبَائِيَّة'],
      attributes: { color: 'yellow', io: 'output', power: 'electric' },
      tags: ['light', 'lamp', 'electricity', 'idea', 'science'],
      worlds: ['robotics-factory', 'science-valley', 'logic-lab', 'code-planet'],
      related: ['switch', 'lamp'],
    },
    'robot-arm': {
      words: ['robot arm/robot arms', 'bras robotisé/bras robotisés', 'ذِرَاعٌ آلِيَّة/أَذْرُعٌ آلِيَّة'],
      attributes: { color: 'orange', power: 'electric' },
      tags: ['gripper', 'factory', 'machine'],
      difficulty: 2,
    },
    antenna: {
      words: ['antenna/antennas', 'antenne/antennes', 'هَوَائِيّ/هَوَائِيَّات'],
      tags: ['signal', 'radio', 'aerial', 'dish', 'electronics'],
      difficulty: 3,
      alt: text('dish antenna', 'antenne parabolique', 'هَوَائِيٌّ عَلَى شَكْلِ طَبَق'),
    },
    switch: {
      words: ['switch/switches', 'interrupteur/interrupteurs', 'مِفْتَاحٌ كَهْرَبَائِيّ/مَفَاتِيحُ كَهْرَبَائِيَّة'],
      attributes: { io: 'input' },
      tags: ['on', 'off', 'button', 'electricity', 'light switch'],
      difficulty: 2,
      related: ['light-bulb'],
    },
    magnet: {
      words: ['magnet/magnets', 'aimant/aimants', 'مِغْنَاطِيس/مَغَانِط'],
      attributes: { color: 'red' },
      tags: ['magnetism', 'metal', 'science', 'attract'],
      worlds: ['robotics-factory', 'science-valley', 'logic-lab', 'code-planet'],
    },
    screwdriver: {
      words: ['screwdriver/screwdrivers', 'tournevis/tournevis', 'مِفَكّ/مِفَكَّات'],
      attributes: { color: 'purple', power: 'manual' },
      tags: ['tool', 'repair', 'screw', 'workshop'],
    },
    drone: {
      words: ['drone/drones', 'drone/drones', 'طَائِرَةٌ مُسَيَّرَة/طَائِرَاتٌ مُسَيَّرَة'],
      attributes: { power: 'electric', travels: 'air' },
      tags: ['flying', 'propeller', 'remote control', 'camera'],
      difficulty: 2,
    },
  },
);
