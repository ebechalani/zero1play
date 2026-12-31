// The first robot games are in `first.ts`. In these the orders are given, or they lie on a wheel.
import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'follow-the-arrows', engineId: 'robot-grid', group: 'coding',
    preset: {
      mode: 'read',
      levels: {
        1: { cols: 4, rows: 3, walls: 2, items: 1, answer: 'steps', orders: 5, rounds: 5 },
        2: { cols: 5, rows: 4, walls: 4, items: 0, answer: 'path', orders: 8, rounds: 5 },
        3: { cols: 6, rows: 5, walls: 6, items: 0, answer: 'end', orders: 11, rounds: 5 },
      },
    },
    name: text('Follow the arrows', 'Suis les flèches', 'لِنَتْبَعِ الْأَسْهُم'),
    description: text(
      'A row of arrows is given, and children find out where it leads: step by step with the robot, tile by tile, or at one glance.',
      'Une suite de flèches est donnée, et les enfants trouvent où elle mène : pas à pas avec le robot, case par case, ou d’un seul regard.',
      'يُعطى صف من الأسهم، ويكتشف الأطفال إلى أين يوصل: خطوة خطوة مع الروبوت، أو مربعًا بعد مربع، أو بنظرة واحدة.',
    ),
  },
  {
    id: 'follow-the-turns', engineId: 'robot-grid', group: 'coding',
    preset: {
      mode: 'read-turns',
      levels: {
        1: { cols: 4, rows: 3, walls: 1, items: 1, answer: 'steps', orders: 6, rounds: 5 },
        2: { cols: 5, rows: 4, walls: 3, items: 0, answer: 'path', orders: 9, rounds: 5 },
        3: { cols: 6, rows: 5, walls: 6, items: 0, answer: 'end', orders: 12, rounds: 5 },
      },
    },
    name: text('Forward, left, right', 'Avance, gauche, droite', 'إِلَى الْأَمَام، يَسَارًا، يَمِينًا'),
    description: text(
      'The orders are forward, turn left and turn right, seen from the robot. Children follow them and learn to take its place.',
      'Les ordres sont avancer, tourner à gauche et tourner à droite, vus par le robot. Les enfants les suivent et apprennent à se mettre à sa place.',
      'الأوامر هي التقدم والانعطاف يسارًا والانعطاف يمينًا من منظور الروبوت. يتبعها الأطفال ويتعلمون أن يضعوا أنفسهم مكانه.',
    ),
  },
  {
    id: 'repeat-it', engineId: 'robot-grid', group: 'coding',
    preset: {
      mode: 'loop',
      levels: {
        1: { control: 'arrows', cols: 5, rows: 4, walls: 3, slots: 2, turning: 'given', rounds: 5 },
        2: { control: 'turns', cols: 6, rows: 5, walls: 4, slots: 4, turning: 'set', rounds: 5 },
        3: { control: 'turns', cols: 6, rows: 5, walls: 7, slots: 3, turning: 'until', rounds: 5 },
      },
    },
    name: text('The wheel that repeats', 'La roue qui répète', 'الْعَجَلَةُ الَّتِي تُكَرِّر'),
    description: text(
      'A wheel with very few places repeats its orders until the robot is at the goal. Later there are orders with a condition: if there is a stone in front, turn.',
      'Une roue avec très peu de places répète ses ordres jusqu’à ce que le robot soit au but. Plus tard viennent des ordres avec une condition : s’il y a une pierre devant, tourner.',
      'عجلة فيها أماكن قليلة جدًا تكرر أوامرها حتى يصل الروبوت إلى هدفه. ثم تأتي أوامر مشروطة: إذا كان أمامه حجر ينعطف.',
    ),
  },
];

export default templates;
