// The first story mission, its activities, and the lessons of the core library.
import type { Mission, Sequence } from '@zero1/core';
import { text, type ActivitySeed } from './seed.ts';

export const STORY_ACTIVITIES: ActivitySeed[] = [
  { id: 'spaceship-find-parts', template: 'listen-pick', world: null, ages: [4, 9], skills: ['robot-parts', 'listening-vocabulary'], background: 'bg-space', rules: { rounds: 4 }, title: text('Find the lost parts', 'Trouve les pièces perdues', 'لِنَبْحَثْ عَنِ الْقِطَعِ الضَّائِعَة'), resources: ['battery', 'gear', 'antenna', 'light-bulb', 'wheel', 'motor'] },
  { id: 'spaceship-batteries', template: 'count-tap', world: null, ages: [4, 9], skills: ['count-to-5'], background: 'bg-space', rules: { rounds: 3 }, title: text('Load the batteries', 'Mets les piles', 'لِنُحَمِّلِ الْبَطَّارِيَّات'), resources: ['battery'] },
  { id: 'spaceship-batteries-again', template: 'count-objects', world: null, ages: [4, 9], skills: ['count-to-5'], background: 'bg-space', rules: { rounds: 3 }, title: text('Count together with One', 'Compte avec One', 'لِنَعُدَّ مَعَ وَنْ'), resources: ['battery'], character: 'one' },
  { id: 'spaceship-lights', template: 'continue-pattern', world: null, ages: [4, 9], skills: ['patterns-ab'], background: 'bg-space', rules: { rounds: 4 }, title: text('Switch on the lights', 'Allume les lumières', 'لِنُضِئِ الْأَنْوَار'), resources: ['light-bulb', 'star', 'planet', 'moon'] },
  { id: 'spaceship-way-home', template: 'robot-first-steps', world: null, ages: [4, 9], skills: ['sequencing-commands'], background: 'bg-space', rules: { rounds: 3 }, title: text('Fly home', 'On rentre à la maison', 'الْعَوْدَةُ إِلَى الْبَيْت'), resources: ['earth', 'planet', 'moon'], preset: { robotId: 'rocket' } },
];

export const missions = (now: string): Mission[] => [
  {
    schema: 1, id: 'repair-the-spaceship', version: 1, worldId: 'code-planet', ageRange: [4, 9], cover: null, snapshots: [], origin: 'zero1', status: 'published', createdAt: now, updatedAt: now,
    title: text('Help Zero repair his rocket', 'Aide Zéro à réparer sa fusée', 'لِنُسَاعِدْ زِيرُو عَلَى إِصْلَاحِ صَارُوخِه'),
    description: text('Zero is stuck in space. Find the parts, load the batteries, switch on the lights and fly home.', "Zéro est coincé dans l'espace. Trouve les pièces, mets les piles, allume les lumières et ramène-le à la maison.", 'زِيرُو عَالِقٌ فِي الْفَضَاء. لِنَبْحَثْ عَنِ الْقِطَعِ، وَنُحَمِّلِ الْبَطَّارِيَّاتِ، وَنُضِئِ الْأَنْوَارَ، ثُمَّ نُعِدْهُ إِلَى الْبَيْت.'),
    startId: 'stuck',
    scenes: [
      {
        id: 'stuck', type: 'dialogue', backgroundId: 'bg-space', propId: 'rocket', next: 'parts',
        lines: [
          { speaker: 'zero', expression: 'surprised', voice: {}, text: text('Oh no! My rocket has stopped.', "Oh non ! Ma fusée s'est arrêtée.", 'أُوه! لَقَدْ تَوَقَّفَ صَارُوخِي.') },
          { speaker: 'one', expression: 'encouraging', voice: {}, text: text("Don't worry, Zero. We can repair it together.", "Ne t'inquiète pas, Zéro. Nous allons la réparer ensemble.", 'لَا تَقْلَقْ يَا زِيرُو. سَنُصْلِحُهُ مَعًا.') },
          { speaker: 'zero', expression: 'waving', voice: {}, text: text('Will you help us, captain?', 'Tu nous aides, capitaine ?', 'هَلْ مِنْ مُسَاعَدَةٍ يَا قُبْطَان؟') },
        ],
      },
      { id: 'parts', type: 'activity', activityId: 'spaceship-find-parts', next: 'parts-found', nextIfHard: null },
      {
        id: 'parts-found', type: 'dialogue', backgroundId: 'bg-space', propId: 'gear', next: 'batteries',
        lines: [
          { speaker: 'zero', expression: 'happy', voice: {}, text: text('You found all the parts!', 'Tu as trouvé toutes les pièces !', 'وَجَدْنَا كُلَّ الْقِطَع!') },
          { speaker: 'one', expression: 'explaining', voice: {}, text: text('Now the rocket needs energy. Load the right number of batteries.', "Maintenant, la fusée a besoin d'énergie. Mets le bon nombre de piles.", 'الْآنَ يَحْتَاجُ الصَّارُوخُ إِلَى الطَّاقَة. لِنُحَمِّلِ الْعَدَدَ الصَّحِيحَ مِنَ الْبَطَّارِيَّات.') },
        ],
      },
      { id: 'batteries', type: 'activity', activityId: 'spaceship-batteries', next: 'energy', nextIfHard: 'count-with-one' },
      {
        id: 'count-with-one', type: 'dialogue', backgroundId: 'bg-space', propId: 'battery', next: 'batteries-again',
        lines: [{ speaker: 'one', expression: 'encouraging', voice: {}, text: text('That was tricky! Let us count together, slowly.', "C'était difficile ! Comptons ensemble, doucement.", 'كَانَ ذٰلِكَ صَعْبًا! لِنَعُدَّ مَعًا عَلَى مَهْل.') }],
      },
      { id: 'batteries-again', type: 'activity', activityId: 'spaceship-batteries-again', next: 'energy', nextIfHard: null },
      {
        id: 'energy', type: 'dialogue', backgroundId: 'bg-space', propId: 'light-bulb', next: 'lights',
        lines: [
          { speaker: 'zero', expression: 'celebrating', voice: {}, text: text('We have energy!', "Nous avons de l'énergie !", 'لَدَيْنَا طَاقَة!') },
          { speaker: 'one', expression: 'thinking', voice: {}, text: text('But it is dark. The lights follow a pattern. What comes next?', 'Mais il fait noir. Les lumières suivent un ordre. Qu’est-ce qui vient après ?', 'لٰكِنَّ الظَّلَامَ شَدِيد. الْأَنْوَارُ تَتْبَعُ نَمَطًا. مَاذَا يَأْتِي بَعْدَ ذٰلِك؟') },
        ],
      },
      { id: 'lights', type: 'activity', activityId: 'spaceship-lights', next: 'ready', nextIfHard: null },
      {
        id: 'ready', type: 'dialogue', backgroundId: 'bg-space', propId: 'earth', next: 'way-home',
        lines: [
          { speaker: 'one', expression: 'happy', voice: {}, text: text('Everything works again. Look, there is the Earth!', 'Tout fonctionne de nouveau. Regarde, voilà la Terre !', 'كُلُّ شَيْءٍ يَعْمَلُ مِنْ جَدِيد. هَا هِيَ الْأَرْض!') },
          { speaker: 'zero', expression: 'explaining', voice: {}, text: text('Give the rocket its commands and bring us home.', 'Programme la fusée et ramène-nous à la maison.', 'لِنُعْطِ الصَّارُوخَ الْأَوَامِرَ وَنَعُدْ إِلَى الْبَيْت.') },
        ],
      },
      { id: 'way-home', type: 'activity', activityId: 'spaceship-way-home', next: 'home', nextIfHard: null },
      { id: 'home', type: 'ending', backgroundId: 'bg-beach', propId: 'rocket', rewardId: 'deco-rocket', voice: {}, text: text('We are home again. Thank you, captain! Without you we would still be up there.', 'Nous voilà rentrés. Merci, capitaine ! Sans toi, nous serions encore là-haut.', 'لَقَدْ عُدْنَا إِلَى الْبَيْت. شُكْرًا يَا قُبْطَان! لَوْلَا هٰذِهِ الْمُسَاعَدَةُ لَبَقِينَا فِي الْفَضَاء.') },
    ],
  },
];

const lesson = (now: string, id: string, color: string, title: Sequence['title'], description: Sequence['description'], activityIds: string[], ageRange: Sequence['ageRange'] = [4, 9]): Sequence => ({
  schema: 1, id, version: 1, title, description, steps: activityIds.map((activityId) => ({ activityId })), ageRange, cover: null, color, origin: 'zero1', status: 'published', createdAt: now, updatedAt: now,
});
export const toLesson = lesson;

export const lessons = (now: string): Sequence[] => [
  lesson(now, 'lesson-first-numbers', '#8B5CF6', text('First numbers', 'Premiers nombres', 'الْأَعْدَادُ الْأُولَى'), text('Count, collect, listen and remember.', 'Compter, ramasser, écouter et mémoriser.', 'نَعُدُّ وَنَجْمَعُ وَنَسْتَمِعُ وَنَتَذَكَّر.'), ['count-the-fruit', 'collect-the-eggs', 'the-number-i-hear', 'number-pairs'], [3, 7]),
  lesson(now, 'lesson-first-code', '#2563EB', text('First steps in code', 'Premiers pas en code', 'خُطُوَاتٌ أُولَى فِي الْبَرْمَجَة'), text('From arrows to finding mistakes in a program.', "D'abord les flèches, puis les erreurs à trouver dans un programme.", 'مِنَ الْأَسْهُمِ إِلَى اكْتِشَافِ الْأَخْطَاءِ فِي الْبَرْنَامَج.'), ['first-steps', 'through-the-maze', 'left-or-right', 'find-the-mistake'], [5, 10]),
  lesson(now, 'lesson-every-day', '#FF9640', text('Good every day', 'Bien vivre chaque jour', 'يَوْمِي الْجَمِيل'), text('Habits, feelings and healthy food.', 'Habitudes, émotions et aliments sains.', 'عَادَاتٌ وَمَشَاعِرُ وَطَعَامٌ صِحِّيّ.'), ['what-goes-together', 'how-do-they-feel', 'fruit-or-vegetable', 'safe-on-the-road'], [3, 8]),
  lesson(now, 'lesson-safe-online', '#14B8A6', text('Safe online', 'En sécurité sur internet', 'بِأَمَانٍ عَلَى الْإِنْتَرْنِت'), text('What to keep secret and what is fine to share.', 'Ce qui reste secret et ce que l’on peut partager.', 'مَا نَحْفَظُهُ سِرًّا وَمَا يُمْكِنُ مُشَارَكَتُه.'), ['words-for-heroes', 'secret-or-share', 'the-secret-code'], [6, 12]),
];
