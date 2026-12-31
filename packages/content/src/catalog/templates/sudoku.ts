import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'picture-sudoku', engineId: 'sudoku', group: 'logic', preset: { signs: 'pictures' },
    name: text('Picture sudoku', 'Sudoku en images', 'سُودُوكُو الصُّوَر'),
    description: text(
      'Every picture comes once in each row, column and block. Boards of 4 or 6 rows, with your own pictures or with simple shapes. Also a worksheet.',
      'Chaque image apparaît une seule fois par ligne, par colonne et par bloc. Des grilles de 4 ou 6 lignes, avec vos images ou des formes simples. Aussi en fiche.',
      'تظهر كل صورة مرة واحدة في كل صف وعمود ومربع. ألواح من 4 أو 6 صفوف، بصور من اختيارك أو بأشكال بسيطة. وتتوفر أيضًا ورقة عمل.',
    ),
  },
  {
    id: 'number-sudoku', engineId: 'sudoku', group: 'logic', preset: { signs: 'numbers' },
    name: text('Number sudoku', 'Sudoku des nombres', 'سُودُوكُو الْأَعْدَاد'),
    description: text(
      'The classic with numbers, from 4 × 4 to 9 × 9. Every puzzle has one solution, which children find by thinking and never by guessing. Also a worksheet.',
      'Le classique avec des nombres, de 4 × 4 à 9 × 9. Chaque grille a une seule solution, que les enfants trouvent en raisonnant, jamais au hasard. Aussi en fiche.',
      'اللعبة المعروفة بالأعداد، من 4 × 4 إلى 9 × 9. لكل لوح حل واحد يجده الأطفال بالتفكير لا بالتخمين. وتتوفر أيضًا ورقة عمل.',
    ),
  },
  {
    id: 'sudoku-with-cages', engineId: 'sudoku', group: 'logic', preset: { signs: 'numbers', cages: true },
    name: text('Secret sums', 'Calculs secrets', 'حِسَابَاتٌ سِرِّيَّة'),
    description: text(
      'Coloured groups of squares tell only their result. Children find out which numbers make it, with no number twice in a row or a column. Plus first, then minus and times.',
      'Des groupes de cases colorées ne donnent que leur résultat. Les enfants cherchent les nombres qui conviennent, sans répétition dans une ligne ou une colonne. D’abord des additions, puis des soustractions et des multiplications.',
      'مجموعات خانات ملونة لا تكشف إلا ناتجها. يكتشف الأطفال الأعداد المناسبة من غير تكرار في الصف أو العمود. الجمع أولًا، ثم الطرح والضرب.',
    ),
  },
];

export default templates;
