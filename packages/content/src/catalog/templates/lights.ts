import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'good-night-house', engineId: 'lights', group: 'logic', preset: {},
    name: text('Good night, house', 'Bonne nuit, la maison', 'لَيْلَةً سَعِيدَةً يَا بَيْت'),
    description: text(
      'Every window that children press changes its neighbours, too. They think ahead until the whole house is dark, or lit up for a party. You choose the size of the house and how many presses it takes.',
      'Chaque fenêtre touchée change aussi ses voisines. Les enfants réfléchissent pour que toute la maison soit dans le noir, ou éclairée pour une fête. Vous choisissez la taille de la maison et le nombre d’appuis nécessaires.',
      'كل نافذة يضغطها الأطفال تغيّر جاراتها أيضًا. يفكّرون حتى يصبح البيت كله مظلمًا، أو مضاءً لحفلة. تختار حجم البيت وعدد الضغطات اللازمة.',
    ),
  },
];

export default templates;
