import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['shapes']>(
  { kind: 'shape', category: 'shapes', tags: ['shape', 'geometry', 'mathematics'], worlds: ['logic-lab'] },
  {
    'shape-circle': { words: ['circle/circles', 'cercle/cercles', 'دَائِرَة/دَوَائِر'], attributes: { color: 'blue', sides: '0' }, tags: ['round'] },
    'shape-square': { words: ['square/squares', 'carré/carrés', 'مُرَبَّع/مُرَبَّعَات'], attributes: { color: 'orange', sides: '4' }, tags: ['corners', 'four sides'] },
    'shape-triangle': { words: ['triangle/triangles', 'triangle/triangles', 'مُثَلَّث/مُثَلَّثَات'], attributes: { color: 'green', sides: '3' }, tags: ['corners', 'three sides'] },
    'shape-rectangle': { words: ['rectangle/rectangles', 'rectangle/rectangles', 'مُسْتَطِيل/مُسْتَطِيلَات'], attributes: { color: 'purple', sides: '4' }, tags: ['corners', 'four sides'] },
    'shape-star': { words: ['star/stars', 'étoile/étoiles', 'نَجْمَة/نُجُوم'], attributes: { color: 'yellow' }, tags: ['five points'] },
    'shape-heart': { words: ['heart/hearts', 'cœur/cœurs', 'قَلْب/قُلُوب'], attributes: { color: 'red' }, tags: ['love'] },
    'shape-diamond': { words: ['diamond/diamonds', 'losange/losanges', 'مُعَيَّن/مُعَيَّنَات'], attributes: { color: 'blue', sides: '4' }, tags: ['rhombus', 'four sides'], difficulty: 2 },
    'shape-hexagon': { words: ['hexagon/hexagons', 'hexagone/hexagones', 'شَكْلٌ سُدَاسِيّ/أَشْكَالٌ سُدَاسِيَّة'], attributes: { sides: '6' }, tags: ['six sides', 'honeycomb'], difficulty: 2 },
    'shape-oval': { words: ['oval/ovals', 'ovale/ovales', 'شَكْلٌ بَيْضَوِيّ/أَشْكَالٌ بَيْضَوِيَّة'], attributes: { color: 'pink', sides: '0' }, tags: ['ellipse', 'egg shape', 'round'], difficulty: 2 },
  },
);
