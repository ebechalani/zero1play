import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'build-the-same-tower', engineId: 'tower', group: 'logic', preset: { mode: 'same' },
    name: text('The same tower', 'La même tour', 'الْبُرْجُ نَفْسُه'),
    description: text(
      'Children move coloured rings from pole to pole, always only the top one, until their tower looks like the one under the glass. You choose the number of rings: from 2 to 7.',
      'Les enfants déplacent des anneaux de couleur d’une tige à l’autre, toujours celui du dessus, jusqu’à ce que leur tour ressemble à celle sous la cloche. Vous choisissez le nombre d’anneaux : de 2 à 7.',
      'ينقل الأطفال حلقات ملوّنة من عمود إلى آخر، والعليا وحدها دائمًا، حتى يشبه برجهم البرج الموجود تحت الزجاج. تختار عدد الحلقات: من 2 إلى 7.',
    ),
  },
  {
    id: 'the-moving-tower', engineId: 'tower', group: 'logic', preset: { mode: 'moving' },
    name: text('The moving tower', 'La tour voyageuse', 'الْبُرْجُ الْمُسَافِر'),
    description: text(
      'The famous old puzzle, known as the Tower of Hanoi: children move a tower to another pole, one ring at a time, and never lay a big ring on a small one. With a page to cut out and play on paper.',
      'Le célèbre casse-tête des tours de Hanoï : les enfants déplacent une tour vers une autre tige, un anneau à la fois, sans jamais poser un grand anneau sur un petit. Avec une page à découper pour jouer sur papier.',
      'اللغز القديم المشهور باسم أبراج هانوي: ينقل الأطفال برجًا إلى عمود آخر، حلقة بعد حلقة، ولا يضعون أبدًا حلقة كبيرة فوق حلقة صغيرة. مع ورقة للقصّ واللعب.',
    ),
  },
];

export default templates;
