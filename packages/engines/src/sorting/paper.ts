// How large are the baskets and the cards on a sheet of paper? The cards have to fit into the
// fullest basket, or nobody could glue them in. All numbers are millimetres.

export interface Paper {
  /** Baskets beside each other. */
  cols: number;
  width: number;
  height: number;
  /** Side of a card. */
  card: number;
}

/** What a page has to offer between its head and its foot, when the title and the task are long. */
const PAGE = { width: 180, height: 211 };
const BETWEEN = 5;
/** The line to cut along, with the air around it, and the air around the cards. */
const CUT = 16;
const AROUND_CARDS = 7;

/** Parts of a basket: the tag stands out above the rim, the walls lean in, and woven Ones and Zeros are at the bottom. */
export const PARTS = { tag: 18, rim: 8, ear: 5, lean: 3, air: 2, woven: 8 };

/** The room for cards in a basket. */
export const fieldOf = ({ width, height }: Pick<Paper, 'width' | 'height'>) => ({
  width: width - 2 * (PARTS.ear + PARTS.lean + 0.3),
  height: height - PARTS.tag - PARTS.air - PARTS.woven,
});

/** Side of a card. Little hands cannot cut out less than the first number. */
const [SMALLEST, LARGEST] = [12, 42];
/** A basket is not higher than this, unless its cards need more. */
const HIGH = 112;

/** `fullest` is what the fullest basket has to hold. */
export function planPaper(baskets: number, fullest: number, pieces: number): Paper {
  const cols = baskets <= 3 ? baskets : Math.ceil(baskets / 2);
  const rows = Math.ceil(baskets / cols);
  const width = (PAGE.width - BETWEEN * (cols - 1)) / cols;
  for (let card = LARGEST; ; card -= 0.5) {
    const lines = Math.ceil(pieces / Math.floor((PAGE.width - AROUND_CARDS) / card));
    const free = (PAGE.height - CUT - AROUND_CARDS - lines * card - BETWEEN * (rows - 1)) / rows;
    const field = fieldOf({ width, height: free });
    const needed = Math.ceil(fullest / Math.floor(field.width / card)) * card + free - field.height;
    if (needed <= free || card <= SMALLEST) return { cols, width, height: Math.min(free, Math.max(needed, HIGH)), card };
  }
}
