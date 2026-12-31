// Which pictures there are, and how hard they are. The game chooses from these lists when it plans its
// rounds; the drawings themselves are only loaded with the stage.

export const THEMES = ['animals', 'things'] as const;
export type Theme = (typeof THEMES)[number];

interface Entry {
  theme: Theme;
  /** Figures from the seven pieces: 1 shows most pieces in its outline, 3 hides them all. Simple pictures: how many pieces they have. */
  ease: number;
}
const list = <Id extends string>(...groups: [Theme, number, Id[]][]) =>
  Object.fromEntries(groups.flatMap(([theme, ease, ids]) => ids.map((id) => [id, { theme, ease }]))) as Record<Id, Entry>;

export const FIGURES = list(
  ['animals', 1, ['giraffe', 'dog', 'goat', 'camel', 'horse', 'rabbit', 'duck', 'turtle']],
  ['animals', 2, ['cat', 'swan', 'elephant', 'cow', 'butterfly']],
  ['animals', 3, ['whale', 'fish', 'fox']],
  ['things', 1, ['rocket', 'runner', 'tulip', 'candle', 'teapot']],
  ['things', 2, ['boat', 'plane', 'house', 'acrobat', 'crown']],
  ['things', 3, ['tree', 'shirt', 'arrow', 'heart']],
);
export type FigureId = keyof typeof FIGURES;

export const PICTURES = list(
  ['things', 2, ['lollipop', 'mushroom', 'apple-tree']],
  ['animals', 3, ['kitten', 'goldfish', 'snail']],
  ['things', 3, ['ice-cream', 'sailing-boat', 'balloon']],
  ['animals', 4, ['duckling', 'bear']],
  ['things', 4, ['snowman', 'little-house', 'car']],
  ['animals', 5, ['tortoise', 'moth']],
  ['things', 6, ['space-rocket', 'flower', 'train', 'robot']],
);
export type PictureId = keyof typeof PICTURES;
