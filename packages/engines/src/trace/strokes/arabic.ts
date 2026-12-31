// The 28 Arabic letters, written from right to left: first the body in one go, then what lies
// across it, then the dots. All of them stand on 100. Letters that differ only in their dots
// share a body. Where a letter holds the hand of the next one, its line runs on to the left.
import type { ArabicLetter, Form } from '../signs.ts';

type Place = 'alone' | Form;
type Strokes = readonly string[];

/** The end of a line that waits for the next letter, and the beginning of one that comes from the letter before. */
const OUT = 'L6 100';

const BOAT = 'C14 100 6 86 13 64';
const DEEP = 'C80 136 66 145 47 145C22 145 9 126 17 98';
const HEAD = 'M24 54C42 44 62 56 90 54';
const BELLY = 'C24 142 62 152 90 137';

const BODIES = {
  alif: { alone: ['M50 12L50 100'], final: ['M104 100L70 100C54 100 50 94 50 80L50 12'] },
  boat: {
    alone: [`M106 62C112 84 108 100 86 100L38 100${BOAT}`],
    initial: [`M62 60C62 90 58 100 40 100${OUT}`],
    medial: [`M118 100L82 100C66 100 62 90 62 60C62 90 58 100 40 100${OUT}`],
    final: [`M146 100L124 100C108 100 106 88 106 62C108 90 104 100 84 100L38 100${BOAT}`],
  },
  jim: {
    alone: [`${HEAD}C54 60 24 80 24 108${BELLY}`],
    initial: [`${HEAD}C66 62 60 100 34 100${OUT}`],
    medial: ['M126 100C104 100 88 94 74 78', `${HEAD}C66 62 60 100 34 100${OUT}`],
    final: ['M126 100C104 100 82 94 62 72', `${HEAD}C54 60 24 80 24 108${BELLY}`],
  },
  dal: { alone: ['M42 44C64 54 82 72 76 88C71 102 46 103 20 98'], final: ['M118 100C96 100 72 84 46 40C62 60 80 72 75 88C70 102 46 103 20 98'] },
  ra: { alone: ['M66 62C76 92 62 126 22 134'], final: ['M116 100C90 100 76 92 68 64C76 92 62 126 22 134'] },
  sin: {
    alone: [`M142 62C147 86 142 100 129 100C115 100 112 90 112 68C112 90 109 100 96 100C83 100 80 90 80 68L80 112${DEEP}`],
    initial: [`M120 62C125 86 120 100 107 100C93 100 90 90 90 68C90 90 87 100 74 100C61 100 58 90 58 68C58 90 54 100 40 100${OUT}`],
    medial: [`M160 100L140 100C124 100 120 90 120 62C120 90 118 100 106 100C93 100 90 90 90 68C90 90 87 100 74 100C61 100 58 90 58 68C58 90 54 100 40 100${OUT}`],
    final: [`M182 100L164 100C146 100 142 90 142 62C142 90 140 100 128 100C115 100 112 90 112 68C112 90 109 100 96 100C83 100 80 90 80 68L80 112${DEEP}`],
  },
  sad: {
    alone: [`M82 98C94 70 116 56 133 63C156 73 148 100 118 100L98 100C84 100 80 92 80 72L80 112${DEEP}`],
    initial: [`M60 98C72 70 94 56 111 63C134 73 126 100 96 100L76 100C62 100 58 92 58 72C58 92 52 100 38 100${OUT}`],
    medial: [`M160 100L62 100C74 70 94 56 111 63C134 73 126 100 96 100L76 100C62 100 58 92 58 72C58 92 52 100 38 100${OUT}`],
    final: [`M182 100L84 100C96 70 116 56 133 63C156 73 148 100 118 100L98 100C84 100 80 92 80 72L80 112${DEEP}`],
  },
  tah: {
    alone: ['M44 96C58 70 80 56 96 63C118 73 110 100 82 100L18 100', 'M44 10L44 98'],
    initial: [`M44 96C58 70 80 56 96 63C118 73 110 100 82 100${OUT}`, 'M44 10L44 98'],
    medial: [`M144 100L46 100C58 70 80 56 96 63C118 73 110 100 82 100${OUT}`, 'M44 10L44 98'],
    final: ['M144 100L46 100C58 70 80 56 96 63C118 73 110 100 82 100L18 100', 'M44 10L44 98'],
  },
  ayn: {
    alone: ['M76 56C58 40 32 46 32 64C32 82 54 84 76 78C46 82 20 92 20 116C20 146 58 152 88 138'],
    initial: [`M80 56C62 40 38 46 38 66C38 86 58 92 82 90C58 92 48 100 28 100${OUT}`],
    medial: [`M124 100C94 100 72 86 52 62C44 46 98 46 90 62C80 82 58 100 34 100${OUT}`],
    final: ['M124 100C94 98 72 84 54 62C46 46 100 46 92 62C80 82 22 88 22 116C22 146 60 152 90 138'],
  },
  fa: {
    alone: [`M106 82C88 86 74 78 74 64C74 50 86 44 94 48C106 54 110 76 106 88C102 98 94 100 80 100L38 100${BOAT}`],
    initial: [`M78 82C60 86 46 78 46 64C46 50 58 44 66 48C78 54 82 76 78 88C74 98 66 100 52 100${OUT}`],
    medial: [`M126 100L62 100C46 100 40 88 40 74C40 58 50 50 62 50C74 50 84 58 84 74C84 90 72 100 54 100${OUT}`],
    final: [`M156 100L92 100C76 100 70 88 70 74C70 58 80 50 92 50C104 50 114 58 114 74C114 90 102 100 84 100L38 100${BOAT}`],
  },
  qaf: {
    alone: ['M90 80C70 84 56 76 56 62C56 48 68 42 76 46C90 52 94 82 92 108C90 134 72 145 52 145C24 145 10 126 18 98'],
    initial: [`M78 82C60 86 46 78 46 64C46 50 58 44 66 48C78 54 82 76 78 88C74 98 66 100 52 100${OUT}`],
    medial: [`M126 100L62 100C46 100 40 88 40 74C40 58 50 50 62 50C74 50 84 58 84 74C84 90 72 100 54 100${OUT}`],
    final: ['M140 100L80 100C62 100 56 88 56 74C56 58 66 50 76 50C90 50 96 66 95 98C94 132 74 145 52 145C24 145 10 126 18 98'],
  },
  kaf: {
    alone: [`M98 12L98 80C98 96 90 100 74 100L38 100${BOAT}`, 'M70 40C54 38 50 50 60 54C70 58 64 70 46 68'],
    initial: [`M92 12L46 44C64 54 90 68 86 86C83 100 68 100 52 100${OUT}`],
    medial: [`M128 100C100 100 78 80 46 44C64 58 90 70 86 86C83 100 68 100 52 100${OUT}`, 'M92 12L46 44'],
    final: [`M144 100L116 100C102 100 98 94 98 80L98 12L98 80C98 96 90 100 74 100L38 100${BOAT}`, 'M70 40C54 38 50 50 60 54C70 58 64 70 46 68'],
  },
  lam: {
    alone: ['M78 12L78 110C78 136 64 145 46 145C22 145 10 128 17 102'],
    initial: [`M54 12L54 80C54 96 48 100 34 100${OUT}`],
    medial: [`M108 100L74 100C58 100 54 94 54 80L54 12L54 80C54 96 48 100 34 100${OUT}`],
    final: ['M128 100L98 100C82 100 78 94 78 80L78 12L78 110C78 136 64 145 46 145C22 145 10 128 17 102'],
  },
  mim: {
    alone: ['M34 96C34 72 52 60 68 66C88 74 82 100 60 100C44 100 28 98 27 114L27 145'],
    initial: [`M36 96C34 74 52 60 68 66C88 74 82 100 56 100${OUT}`],
    medial: [`M126 100L50 100C32 100 34 68 58 64C82 62 86 100 58 100${OUT}`],
    final: ['M126 100L54 100C34 100 38 68 60 64C84 62 88 100 60 100C40 100 28 100 27 116L27 145'],
  },
  nun: {
    alone: ['M88 68C98 104 92 145 52 145C14 145 6 116 18 88'],
    initial: [`M62 60C62 90 58 100 40 100${OUT}`],
    medial: [`M118 100L82 100C66 100 62 90 62 60C62 90 58 100 40 100${OUT}`],
    final: ['M130 100L108 100C92 100 88 90 88 68C98 104 92 145 52 145C14 145 6 116 18 88'],
  },
  ha: {
    alone: ['M46 46C22 62 14 100 46 100C78 100 82 66 46 46'],
    initial: [`M36 48C66 36 96 56 94 80C93 96 84 100 70 100C50 100 40 94 40 82C40 66 64 66 66 82C67 96 56 100 44 100${OUT}`],
    medial: [`M128 100L70 100C46 98 40 52 64 52C88 52 84 86 64 100C44 114 40 144 62 144C86 144 88 112 64 100${OUT}`],
    final: ['M116 100C94 100 80 90 78 56C60 44 26 52 26 78C26 106 72 106 78 78'],
  },
  waw: {
    alone: ['M74 80C56 86 40 78 40 64C40 50 52 44 60 48C74 54 80 82 70 106C62 124 42 136 16 134'],
    final: ['M118 100L66 100C48 100 40 88 40 74C40 58 50 50 60 50C74 50 80 66 77 86C73 114 46 136 16 134'],
  },
  ya: {
    alone: ['M96 62C82 42 54 48 56 66C58 84 94 78 94 106C94 128 70 138 48 138C20 138 8 118 17 92'],
    initial: [`M62 60C62 90 58 100 40 100${OUT}`],
    medial: [`M118 100L82 100C66 100 62 90 62 60C62 90 58 100 40 100${OUT}`],
    final: ['M124 100C108 100 104 82 88 80C70 78 66 94 80 100C96 107 96 138 50 138C20 138 8 118 17 92'],
  },
} satisfies Record<string, Partial<Record<Place, Strokes>>>;

/** So many dots lie around a place, the right one first. */
const one = (x: number, y: number): Strokes => [`M${x} ${y}`];
const two = (x: number, y: number): Strokes => [`M${x + 13} ${y}`, `M${x - 13} ${y}`];
const three = (x: number, y: number): Strokes => [...two(x, y), `M${x} ${y - 21}`];

/** Where the dots of a letter are, for each of its places. */
type Dots = Record<Place, Strokes>;
const onTooth = (dots: typeof one, alone: Strokes, y: number, final = alone): Dots => ({ alone, initial: dots(62, y), medial: dots(62, y), final });
const all = (dots: Strokes): Dots => ({ alone: dots, initial: dots, medial: dots, final: dots });

const LETTERS: Record<ArabicLetter, [body: keyof typeof BODIES, dots?: Dots]> = {
  alif: ['alif'],
  ba: ['boat', onTooth(one, one(60, 126), 126)],
  ta: ['boat', onTooth(two, two(60, 58), 34)],
  tha: ['boat', onTooth(three, three(60, 62), 38)],
  jim: ['jim', { alone: one(62, 106), initial: one(56, 126), medial: one(56, 126), final: one(62, 106) }],
  hah: ['jim'],
  kha: ['jim', all(one(56, 24))],
  dal: ['dal'],
  dhal: ['dal', { ...all(one(46, 14)), final: one(48, 12) }],
  ra: ['ra'],
  zay: ['ra', all(one(64, 34))],
  sin: ['sin'],
  shin: ['sin', { alone: three(112, 40), initial: three(90, 40), medial: three(90, 40), final: three(112, 40) }],
  sad: ['sad'],
  dad: ['sad', { alone: one(118, 34), initial: one(96, 34), medial: one(96, 34), final: one(118, 34) }],
  tah: ['tah'],
  zah: ['tah', all(one(84, 34))],
  ayn: ['ayn'],
  ghayn: ['ayn', { alone: one(56, 20), initial: one(60, 20), medial: one(72, 22), final: one(74, 22) }],
  fa: ['fa', { alone: one(92, 20), initial: one(64, 20), medial: one(62, 22), final: one(92, 22) }],
  qaf: ['qaf', { alone: two(74, 18), initial: two(64, 20), medial: two(62, 22), final: two(76, 22) }],
  kaf: ['kaf'],
  lam: ['lam'],
  mim: ['mim'],
  nun: ['nun', onTooth(one, one(52, 78), 34)],
  ha: ['ha'],
  waw: ['waw'],
  ya: ['ya', onTooth(two, two(52, 166), 126)],
};

/** The strokes of a letter: alone, or inside a word. */
export function arabicStrokes(letter: ArabicLetter, form?: Form): Strokes {
  const [name, dots] = LETTERS[letter];
  const body: Partial<Record<Place, Strokes>> = BODIES[name];
  const place = form && body[form] ? form : 'alone';
  return [...body[place]!, ...(dots?.[place] ?? [])];
}
