import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'reach-the-goal', engineId: 'reach', group: 'math', preset: { mode: 'goal' },
    name: text('Reach the number', 'Atteins le nombre', 'لِنَصِلْ إِلَى الْعَدَد'),
    description: text(
      'Two number stones and a sign melt into a new stone, until the number is reached. You choose the signs, the largest number and how many stones there are.',
      'Deux pierres et un signe fondent en une nouvelle pierre, jusqu’à atteindre le nombre. Vous choisissez les opérations, le plus grand nombre et la quantité de pierres.',
      'ينصهر حجران مع إشارة في حجر جديد، حتى نصل إلى العدد المطلوب. تختارون العمليات وأكبر عدد وكم حجرًا يظهر.',
    ),
  },
  {
    id: 'make-twenty-four', engineId: 'reach', group: 'math', preset: { mode: 'twenty-four' },
    name: text('Make twenty-four', 'Fais vingt-quatre', 'لِنُكَوِّنْ أَرْبَعَةً وَعِشْرِين'),
    description: text(
      'The classic puzzle: four numbers, each used exactly once, have to make 24. Every task can be solved, and there is help that finds the next good step.',
      'Le casse-tête classique : quatre nombres, utilisés chacun une seule fois, doivent faire 24. Chaque tâche a une solution, et une aide montre la prochaine bonne étape.',
      'اللغز المعروف: أربعة أعداد يُستعمل كل منها مرة واحدة لتكوين 24. لكل مسألة حل، وهناك مساعدة تبيّن الخطوة الجيدة التالية.',
    ),
  },
  {
    id: 'hit-the-target', engineId: 'reach', group: 'math', preset: { mode: 'target' },
    name: text('Arrows on the target', 'Des flèches sur la cible', 'سِهَامٌ عَلَى الْهَدَف'),
    description: text(
      'Children throw arrows at rings with numbers: they add up the points, reach a number exactly, or find two different ways to it.',
      'Les enfants lancent des flèches sur des anneaux numérotés : ils additionnent les points, atteignent un nombre exact ou trouvent deux façons d’y arriver.',
      'يرمي الأطفال السهام على حلقات فيها أعداد: يجمعون النقاط، أو يصلون إلى عدد محدد تمامًا، أو يجدون طريقتين مختلفتين للوصول إليه.',
    ),
  },
];

export default templates;
