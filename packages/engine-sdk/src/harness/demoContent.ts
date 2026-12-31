// Names and facts for the pictures that demos use. The real library lives in @zero1/content.
import { zBackdrop, zCatalog, zResource, type Catalog, type FileRef, type LocalizedText, type Resource, type ResourceKind } from '@zero1/core';

export const text = (en: string, fr: string, ar: string): LocalizedText => ({ en, fr, ar });

const FARM = { habitat: 'farm' };
const FOREST = { habitat: 'forest' };
const SAVANNA = { habitat: 'savanna' };
const SEA = { habitat: 'sea' };
const red = { color: 'red' };
const yellow = { color: 'yellow' };
const green = { color: 'green' };

type Row = [id: string, en: string, fr: string, ar: string, attributes?: Record<string, string>];

const THINGS: { kind: ResourceKind; category: string; subcategory: string; rows: Row[] }[] = [
  {
    kind: 'animal', category: 'animals', subcategory: 'farm-animals',
    rows: [
      ['cow', 'Cow', 'Vache', 'بَقَرَةٌ', FARM],
      ['sheep', 'Sheep', 'Mouton', 'خَرُوفٌ', FARM],
      ['horse', 'Horse', 'Cheval', 'حِصَانٌ', FARM],
      ['hen', 'Hen', 'Poule', 'دَجَاجَةٌ', FARM],
      ['duck', 'Duck', 'Canard', 'بَطَّةٌ', FARM],
      ['goat', 'Goat', 'Chèvre', 'مَاعِزٌ', FARM],
      ['donkey', 'Donkey', 'Âne', 'حِمَارٌ', FARM],
      ['rabbit', 'Rabbit', 'Lapin', 'أَرْنَبٌ', FARM],
    ],
  },
  {
    kind: 'animal', category: 'animals', subcategory: 'pets',
    rows: [
      ['cat', 'Cat', 'Chat', 'قِطَّةٌ'],
      ['dog', 'Dog', 'Chien', 'كَلْبٌ'],
      ['parrot', 'Parrot', 'Perroquet', 'بَبَّغَاءُ'],
    ],
  },
  {
    kind: 'animal', category: 'animals', subcategory: 'wild-animals',
    rows: [
      ['lion', 'Lion', 'Lion', 'أَسَدٌ', SAVANNA],
      ['elephant', 'Elephant', 'Éléphant', 'فِيلٌ', SAVANNA],
      ['giraffe', 'Giraffe', 'Girafe', 'زَرَافَةٌ', SAVANNA],
      ['zebra', 'Zebra', 'Zèbre', 'حِمَارٌ وَحْشِيٌّ', SAVANNA],
      ['bear', 'Bear', 'Ours', 'دُبٌّ', FOREST],
      ['fox', 'Fox', 'Renard', 'ثَعْلَبٌ', FOREST],
      ['owl', 'Owl', 'Hibou', 'بُومَةٌ', FOREST],
      ['fish', 'Fish', 'Poisson', 'سَمَكَةٌ', SEA],
      ['whale', 'Whale', 'Baleine', 'حُوتٌ', SEA],
      ['dolphin', 'Dolphin', 'Dauphin', 'دُلْفِينٌ', SEA],
      ['octopus', 'Octopus', 'Pieuvre', 'أُخْطُبُوطٌ', SEA],
    ],
  },
  {
    kind: 'animal', category: 'animals', subcategory: 'small-animals',
    rows: [
      ['bee', 'Bee', 'Abeille', 'نَحْلَةٌ'],
      ['butterfly', 'Butterfly', 'Papillon', 'فَرَاشَةٌ'],
      ['ladybug', 'Ladybird', 'Coccinelle', 'دَعْسُوقَةٌ'],
      ['snail', 'Snail', 'Escargot', 'حَلَزُونٌ'],
      ['frog', 'Frog', 'Grenouille', 'ضِفْدَعٌ'],
    ],
  },
  {
    kind: 'object', category: 'food', subcategory: 'fruits',
    rows: [
      ['apple', 'Apple', 'Pomme', 'تُفَّاحَةٌ', red],
      ['strawberry', 'Strawberry', 'Fraise', 'فَرَاوْلَةٌ', red],
      ['cherry', 'Cherry', 'Cerise', 'كَرَزَةٌ', red],
      ['banana', 'Banana', 'Banane', 'مَوْزَةٌ', yellow],
      ['lemon', 'Lemon', 'Citron', 'لَيْمُونَةٌ', yellow],
      ['pineapple', 'Pineapple', 'Ananas', 'أَنَانَاسٌ', yellow],
      ['pear', 'Pear', 'Poire', 'إِجَّاصَةٌ', green],
      ['watermelon', 'Watermelon', 'Pastèque', 'بَطِّيخَةٌ', green],
      ['orange', 'Orange', 'Orange', 'بُرْتُقَالَةٌ'],
      ['grapes', 'Grapes', 'Raisin', 'عِنَبٌ'],
    ],
  },
  {
    kind: 'object', category: 'food', subcategory: 'vegetables',
    rows: [
      ['carrot', 'Carrot', 'Carotte', 'جَزَرَةٌ'],
      ['tomato', 'Tomato', 'Tomate', 'طَمَاطِمُ', red],
      ['corn', 'Corn', 'Maïs', 'ذُرَةٌ', yellow],
      ['broccoli', 'Broccoli', 'Brocoli', 'بْرُوكُلِي', green],
      ['mushroom', 'Mushroom', 'Champignon', 'فُطْرٌ'],
    ],
  },
  {
    kind: 'object', category: 'food', subcategory: 'meals',
    rows: [
      ['bread', 'Bread', 'Pain', 'خُبْزٌ'],
      ['cheese', 'Cheese', 'Fromage', 'جُبْنٌ', yellow],
      ['milk', 'Milk', 'Lait', 'حَلِيبٌ'],
      ['egg', 'Egg', 'Œuf', 'بَيْضَةٌ'],
      ['honey', 'Honey', 'Miel', 'عَسَلٌ'],
    ],
  },
  {
    kind: 'object', category: 'nature', subcategory: 'sky',
    rows: [
      ['sun', 'Sun', 'Soleil', 'شَمْسٌ', yellow],
      ['moon', 'Moon', 'Lune', 'قَمَرٌ'],
      ['star', 'Star', 'Étoile', 'نَجْمَةٌ', yellow],
      ['cloud', 'Cloud', 'Nuage', 'سَحَابَةٌ'],
      ['rainbow', 'Rainbow', 'Arc-en-ciel', 'قَوْسُ قُزَحٍ'],
    ],
  },
  {
    kind: 'object', category: 'nature', subcategory: 'plants',
    rows: [
      ['tree', 'Tree', 'Arbre', 'شَجَرَةٌ', green],
      ['flower', 'Flower', 'Fleur', 'زَهْرَةٌ'],
      ['leaf', 'Leaf', 'Feuille', 'وَرَقَةُ شَجَرٍ', green],
    ],
  },
  {
    kind: 'number', category: 'numbers', subcategory: 'digits',
    rows: [
      ['number-0', 'Zero', 'Zéro', 'صِفْرٌ'],
      ['number-1', 'One', 'Un', 'وَاحِدٌ'],
      ['number-2', 'Two', 'Deux', 'اِثْنَانِ'],
      ['number-3', 'Three', 'Trois', 'ثَلَاثَةٌ'],
      ['number-4', 'Four', 'Quatre', 'أَرْبَعَةٌ'],
      ['number-5', 'Five', 'Cinq', 'خَمْسَةٌ'],
      ['number-6', 'Six', 'Six', 'سِتَّةٌ'],
      ['number-7', 'Seven', 'Sept', 'سَبْعَةٌ'],
      ['number-8', 'Eight', 'Huit', 'ثَمَانِيَةٌ'],
      ['number-9', 'Nine', 'Neuf', 'تِسْعَةٌ'],
      ['number-10', 'Ten', 'Dix', 'عَشَرَةٌ'],
    ],
  },
  {
    kind: 'letter', category: 'letters', subcategory: 'arabic',
    rows: [
      ['letter-ar-alif', 'Alif', 'Alif', 'أَلِفٌ'],
      ['letter-ar-ba', 'Ba', 'Ba', 'بَاءٌ'],
      ['letter-ar-ta', 'Ta', 'Ta', 'تَاءٌ'],
      ['letter-ar-jim', 'Jim', 'Jim', 'جِيمٌ'],
      ['letter-ar-sin', 'Sin', 'Sin', 'سِينٌ'],
    ],
  },
];

/** With the same sky and darkness as in the real library, because both change how a game looks. */
const BACKGROUNDS: [id: string, en: string, fr: string, ar: string, sky: string, dark?: boolean][] = [
  ['bg-beach', 'Beach', 'Plage', 'شَاطِئٌ', '#6ABEF5'],
  ['bg-city', 'City', 'Ville', 'مَدِينَةٌ', '#7CC7F9'],
  ['bg-classroom', 'Classroom', 'Classe', 'صَفٌّ', '#FEE8D7'],
  ['bg-cyber', 'Digital city', 'Ville numérique', 'مَدِينَةٌ رَقْمِيَّةٌ', '#2D2F83', true],
  ['bg-desert', 'Desert', 'Désert', 'صَحْرَاءُ', '#7EC6F0'],
  ['bg-dinosaur', 'Land of the dinosaurs', 'Pays des dinosaures', 'أَرْضُ الدِّينَاصُورَاتِ', '#FFD9A8'],
  ['bg-factory', 'Factory', 'Usine', 'مَصْنَعٌ', '#B7CCE5'],
  ['bg-farm', 'Farm', 'Ferme', 'مَزْرَعَةٌ', '#7CC7F9'],
  ['bg-forest', 'Forest', 'Forêt', 'غَابَةٌ', '#9EDC94'],
  ['bg-games', 'Garden of games', 'Jardin des jeux', 'حَدِيقَةُ الْأَلْعَابِ', '#79CDF5'],
  ['bg-jungle', 'Jungle', 'Jungle', 'أَدْغَالٌ', '#8FD8A0'],
  ['bg-kingdom', 'Kingdom', 'Royaume', 'مَمْلَكَةٌ', '#9190F2'],
  ['bg-lab', 'Laboratory', 'Laboratoire', 'مُخْتَبَرٌ', '#6DD3CA'],
  ['bg-space', 'Space', 'Espace', 'فَضَاءٌ', '#141046', true],
  ['bg-studio', 'Studio', 'Atelier', 'مَرْسَمٌ', '#F5C5DA'],
  ['bg-underwater', 'Under the sea', 'Sous la mer', 'أَعْمَاقُ الْبَحْرِ', '#1B6FC0', true],
  ['bg-valley', 'Valley', 'Vallée', 'وَادٍ', '#84CDF9'],
  ['bg-winter', 'Winter', 'Hiver', 'شِتَاءٌ', '#BFE3FA'],
];

/** Addresses behind the made-up hashes of demo files. */
const addresses = new Map<string, string>();
export const addressOf = (file: FileRef): string | undefined => addresses.get(file.hash);

/** A file reference for anything the workbench can load, for example a picture that is not in the library yet. */
export function demoFile(url: string, facts: Partial<FileRef> = {}): FileRef {
  let hash = '';
  for (let part = 0; hash.length < 64; part++) {
    let value = 2166136261 ^ part;
    for (let i = 0; i < url.length; i++) value = Math.imul(value ^ url.charCodeAt(i), 16777619);
    hash += (value >>> 0).toString(16).padStart(8, '0');
  }
  addresses.set(hash, url);
  return { hash, mime: 'image/svg+xml', bytes: 1000, width: 512, height: 512, ...facts };
}

const NOW = '2026-01-01T00:00:00.000Z';

/** A complete resource from the few facts that matter in a demo. */
export function demoResource(facts: { id: string } & Partial<Resource>): Resource {
  return zResource.parse({ version: 1, kind: 'object', category: 'demo', name: { en: facts.id }, createdAt: NOW, updatedAt: NOW, ...facts });
}

const picture = (id: string) => demoFile(`/art/objects/${id}.svg`);

const known = new Map<string, Resource>();
for (const { rows, ...group } of THINGS) {
  for (const [id, en, fr, ar, attributes = {}] of rows) known.set(id, demoResource({ id, ...group, name: text(en, fr, ar), attributes, image: picture(id) }));
}
for (const [id, en, fr, ar, sky, dark = false] of BACKGROUNDS) {
  known.set(id, demoResource({
    id, kind: 'background', category: 'backgrounds', name: text(en, fr, ar),
    image: demoFile(`/art/backgrounds/${id}.svg`, { width: 1600, height: 900 }),
    backdrop: { ...zBackdrop.parse({}), sky, dark },
  }));
}

/** The names of these are complete in all three languages. */
export const DEMO_IDS: readonly string[] = [...known.keys()];

/** Anything else that has a picture, such as `letter-en-a`, is called after its id. */
export function resourceFor(id: string): Resource {
  const found = known.get(id);
  if (found) return found;
  const [kind, , letter] = id.split('-');
  if (kind === 'letter' && letter) return demoResource({ id, kind, category: 'letters', name: { en: letter.toUpperCase(), fr: letter.toUpperCase(), ar: letter.toUpperCase() }, image: picture(id) });
  const name = id.replace(/^[a-z]/, (first) => first.toUpperCase()).replaceAll('-', ' ');
  return demoResource({ id, name: { en: name }, image: picture(id) });
}

export const DEMO_CATALOG: Catalog = zCatalog.parse({
  categories: [
    { id: 'animals', name: text('Animals', 'Animaux', 'حَيَوَانَاتٌ'), color: '#14B8A6', coverId: 'cow' },
    { id: 'food', name: text('Food', 'Nourriture', 'طَعَامٌ'), color: '#FF6B6B', coverId: 'apple' },
    { id: 'nature', name: text('Nature', 'Nature', 'طَبِيعَةٌ'), color: '#5CC45A', coverId: 'tree' },
    { id: 'numbers', name: text('Numbers', 'Nombres', 'أَرْقَامٌ'), color: '#8B5CF6', coverId: 'number-1' },
    { id: 'letters', name: text('Letters', 'Lettres', 'حُرُوفٌ'), color: '#FF9640' },
  ],
  attributes: [
    {
      id: 'habitat', name: text('Home', 'Habitat', 'مَسْكَنٌ'), question: text('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيشُ؟'),
      values: [
        { id: 'farm', name: text('Farm', 'Ferme', 'مَزْرَعَةٌ'), color: '#5CC45A' },
        { id: 'savanna', name: text('Savanna', 'Savane', 'سَافَانَا'), color: '#FBBF24' },
        { id: 'forest', name: text('Forest', 'Forêt', 'غَابَةٌ'), color: '#14B8A6' },
        { id: 'sea', name: text('Sea', 'Mer', 'بَحْرٌ'), color: '#2563EB' },
      ],
    },
    {
      id: 'color', name: text('Colour', 'Couleur', 'لَوْنٌ'), question: text('Which colour is it?', 'De quelle couleur ?', 'مَا لَوْنُهَا؟'),
      values: [
        { id: 'red', name: text('Red', 'Rouge', 'أَحْمَرُ'), color: '#FF6B6B' },
        { id: 'yellow', name: text('Yellow', 'Jaune', 'أَصْفَرُ'), color: '#FBBF24' },
        { id: 'green', name: text('Green', 'Vert', 'أَخْضَرُ'), color: '#5CC45A' },
      ],
    },
  ],
});
