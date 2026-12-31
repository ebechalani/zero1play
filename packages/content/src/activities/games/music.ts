import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-singing-xylophone', world: 'creative-studio', template: 'play-it-back', ages: [4, 10], skills: ['melodies'],
    title: text('The singing xylophone', 'Le xylophone qui chante', 'اَلْإِكْسِيلُوفُونُ الْمُغَنِّي'),
    resources: [],
  },
  {
    id: 'my-piano', world: 'creative-studio', template: 'piano-free', ages: [3, 12], skills: ['melodies', 'music-instruments'],
    title: text('My piano', 'Mon piano', 'بِيَانُو لِي'),
    resources: [],
  },
  {
    id: 'names-of-the-notes', world: 'creative-studio', template: 'name-the-note', ages: [7, 12], skills: ['notes'],
    title: text('Names of the notes', 'Le nom des notes', 'أَسْمَاءُ النُّوتَات'),
    resources: [],
  },
  {
    id: 'play-a-song', world: 'creative-studio', template: 'read-and-play', ages: [6, 12], skills: ['notes', 'melodies'],
    title: text('Play a song', 'Joue une chanson', 'لِنَعْزِفْ أُغْنِيَة'),
    resources: [],
  },
  {
    id: 'clap-with-me', world: 'creative-studio', template: 'clap-the-rhythm', ages: [5, 11], skills: ['rhythm'],
    title: text('Drum with me', 'Tape avec moi', 'لِنَقْرَعِ الطَّبْلَ مَعًا'),
    resources: [],
  },
];

export default games;
