import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'good-night', world: 'logic-lab', template: 'good-night-house', ages: [7, 10], skills: ['reasoning'],
    title: text('Good night, everybody', 'Bonne nuit, tout le monde', 'تُصْبِحُونَ عَلَى خَيْر'),
    resources: [],
    preset: { levels: { 3: { goal: 'sleep' } } },
  },
  {
    id: 'the-big-sleepy-house', world: 'logic-lab', template: 'good-night-house', level: 3, ages: [9, 12], skills: ['reasoning', 'planning'],
    title: text('The big sleepy house', 'La grande maison a sommeil', 'اَلْبَيْتُ الْكَبِيرُ النَّعْسَان'),
    resources: [],
    // Big from the beginning, and everybody wants to sleep.
    preset: { levels: { 1: { size: 4, first: 2, last: 4 }, 2: { size: 5, first: 3, last: 6 }, 3: { goal: 'sleep', first: 6, last: 10 } } },
  },
  {
    id: 'lights-on-for-the-party', world: 'life-city', template: 'good-night-house', ages: [8, 12], skills: ['reasoning', 'planning'],
    title: text('Lights on for the party', 'Lumières pour la fête', 'أَضْوَاءُ الْحَفْلَة'),
    resources: [],
    preset: { levels: { 1: { goal: 'party' }, 2: { goal: 'party' }, 3: { goal: 'party' } } },
  },
  {
    id: 'bedtime-or-party', world: 'life-city', template: 'good-night-house', ages: [8, 12], skills: ['reasoning', 'planning'],
    title: text('Bedtime or party?', 'Dodo ou fête ?', 'نَوْمٌ أَمْ حَفْلَة؟'),
    resources: [],
    preset: { levels: { 1: { goal: 'both' }, 2: { goal: 'both' }, 3: { goal: 'both' } } },
  },
];

export default games;
