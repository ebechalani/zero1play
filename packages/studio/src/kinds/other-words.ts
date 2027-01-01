/*
 * What people also type when they look for a kind of game: its name in another country, an old name,
 * a word from school. Nobody sees these words, only the search reads them. A key is an engine, for
 * all its kinds of games, or one kind. Accents and vowel marks do not matter, and the longest form is
 * enough: "hours" is found with "hour", too.
 */
const WORDS: Record<string, string> = {
  calendar: 'dates تاريخ',
  clock: 'hours watch heures montre',
  columns: 'maths mathématiques رياضيات',
  counting: 'maths mathématiques رياضيات',
  draughts: 'checkers ضامة داما',
  football: 'soccer',
  fractions: 'decimals maths mathématiques رياضيات',
  'grid-paint': 'pixels',
  jigsaw: 'بازل',
  lab: 'experiments expériences تجارب',
  'last-marble': 'nim',
  letters: 'spelling orthographe إملاء',
  mancala: 'oware awale awele',
  map: 'geography géographie جغرافيا',
  'match-words': 'reading lecture',
  mill: 'morris merels mérelles',
  'number-hunt': 'maths mathématiques رياضيات',
  'number-line': 'maths mathématiques رياضيات',
  paint: 'colouring coloring coloriages',
  pattern: 'sequences',
  'robot-grid': 'programming algorithms programmation algorithmes خوارزميات',
  scales: 'weight weigh measure poids peser mesurer',
  share: 'division divide diviser',
  shop: 'money argent مال نقود متجر دكان',
  sums: 'maths mathématiques رياضيات',
  tangram: 'geometry géométrie هندسة',
  trace: 'handwriting graphisme',
  typing: 'typing dactylographie طباعة',

  'guess-the-word': 'hangman pendu',
  'light-the-lamps': 'binary binaire ثنائي',
  'mirror-painting': 'symmetry symétrie',
  'mirror-the-pattern': 'symmetry symétrie',
  'read-with-fingers': 'braille بريل برايل',
  'short-and-long': 'morse مورس telegraph télégraphe تلغراف',
  'the-moving-tower': 'hanoi هانوي',
  'three-in-a-row': 'tic-tac-toe tictactoe noughts crosses morpions xo',
  'trace-shapes': 'geometry géométrie هندسة',
};

export const KINDS_WITH_OTHER_WORDS = Object.keys(WORDS);

export const otherWords = (engineId: string, templateId: string | null) => [engineId, templateId ?? ''].map((id) => WORDS[id] ?? '').join(' ');
