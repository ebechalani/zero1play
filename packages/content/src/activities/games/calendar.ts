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
    title: text('How many more sleeps?', 'Encore combien de dodos ?', 'كَمْ لَيْلَةً بَقِيَت؟'),
    resources: [],
  },
  {
    id: 'days-months-seasons', world: 'life-city', template: 'the-round-year', ages: [5, 9], skills: ['calendar'],
    title: text('The merry-go-round of days', 'Le manège des jours', 'دَائِرَةُ الْأَيَّام'),
    resources: [],
  },
];

export default games;
