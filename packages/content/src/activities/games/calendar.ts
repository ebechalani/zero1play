import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'a-page-of-the-calendar', world: 'life-city', template: 'find-the-day', ages: [6, 10], skills: ['calendar'],
    title: text('A page of the calendar', 'Une page du calendrier', 'صَفْحَةٌ مِنَ التَّقْوِيم'),
    resources: [],
  },
  {
    id: 'nine-more-sleeps', world: 'life-city', template: 'count-the-days', ages: [7, 12], skills: ['calendar'],
    title: text('Nine more sleeps', 'Encore neuf dodos', 'بَعْدَ تِسْعِ لَيَالٍ'),
    resources: [],
  },
  {
    id: 'days-months-seasons', world: 'life-city', template: 'the-round-year', ages: [5, 9], skills: ['calendar'],
    title: text('Days, months and seasons', 'Jours, mois et saisons', 'أَيَّامٌ وَأَشْهُرٌ وَفُصُول'),
    resources: [],
  },
];

export default games;
