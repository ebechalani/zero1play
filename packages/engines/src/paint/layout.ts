// Where the sheet lies, and where the colours, the tools and the buttons find room around it.

export interface Room {
  /** From the side where reading starts. */
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Shelf extends Room {
  /** Things next to each other, and lines of them. A shelf at the side has its lines side by side. */
  isColumn: boolean;
  lines: number;
  /** Room of one thing along the shelf and across it. */
  along: number;
  across: number;
}
export interface TablePlan {
  sheet: Room;
  tray: Shelf;
  tools: Shelf | null;
  buttons: Shelf;
}
export interface TableNeeds {
  /** How many colours, tools and buttons there are. */
  tray: number;
  tools: number;
  buttons: number;
  /** Width of the sheet divided by its height. Without one it takes all the room there is. */
  aspect?: number;
  /** `env.scale`. */
  scale?: number;
}

const GAP = 14;
/** Around the things of a shelf. */
export const PAD = 5;
/** What small fingers still hit. */
const LEAST = 44;
/** What is comfortable: more on a big board, where children stand in front of it. */
const goodFor = (width: number, height: number) => Math.min(100, Math.max(60, Math.min(width, height) * 0.13));
const SIZES = [46, 52, 58, 66, 76, 88, 100];
/** Crayons look best standing in a row below the sheet, so that may cost a little of it. */
const ROW_BONUS = 1.08;

type Side = 'top' | 'bottom' | 'start' | 'end';
type Name = 'tray' | 'tools' | 'buttons';
interface Wish {
  name: Name;
  side: Side;
  lines: number;
}

const wishes = (name: Name, count: number, sides: Side[]): (Wish | null)[] =>
  count === 0 ? [null] : sides.flatMap((side) => [1, 2, 3].filter((lines) => lines === 1 || count >= lines * 2).map((lines) => ({ name, side, lines })));

/** Tries every arrangement. The largest sheet wins, as long as the things around it are not too small. */
export function planTable(width: number, height: number, { tray, tools, buttons, aspect, scale = 1 }: TableNeeds): TablePlan {
  const counts: Record<Name, number> = { tray, tools, buttons };
  const good = goodFor(width, height) * scale;
  let best: TablePlan | null = null;
  let bestScore = -Infinity;
  for (const across of SIZES) {
    for (const a of wishes('buttons', buttons, ['top', 'end'])) {
      for (const b of wishes('tray', tray, ['bottom', 'end'])) {
        for (const c of wishes('tools', tools, ['bottom', 'start'])) {
          const shelves = [a, b, c].filter((wish) => wish !== null);
          const plan = arrange(width, height, shelves, counts, across, aspect);
          if (!plan) continue;
          const things = shelves.map(({ name }) => Math.min(plan[name]!.along, across) / good);
          const comfort = things.reduce((sum, share) => sum + Math.min(1, share), 0) / things.length;
          // A sheet with a fixed shape is as good as its shorter side, whatever is left beside it.
          const score = plan.sheet.width * plan.sheet.height * comfort ** 0.8 * (b?.side === 'bottom' ? ROW_BONUS : 1) - shelves.reduce((sum, { lines }) => sum + lines, 0);
          if (score > bestScore) [best, bestScore] = [plan, score];
        }
      }
    }
  }
  // While a tablet is being turned, the stage can be a narrow strip for a moment. Without a plan the sheet would
  // go away, and the painting with it.
  return best ?? arrange(Math.max(width, 340), Math.max(height, 380), [{ name: 'buttons', side: 'top', lines: 1 }, { name: 'tray', side: 'bottom', lines: 2 }], { ...counts, tools: 0 }, 44, aspect, 1)!;
}

function arrange(width: number, height: number, shelves: Wish[], counts: Record<Name, number>, across: number, aspect?: number, least = LEAST): TablePlan | null {
  const thick = (lines: number) => lines * across + 2 * PAD;
  let [left, right, top, bottom] = [0, width, 0, height];
  const plan: Partial<Record<Name, Shelf>> = {};
  const place = ({ name, side, lines }: Wish): boolean => {
    const isColumn = side === 'start' || side === 'end';
    const size = thick(lines);
    const length = isColumn ? bottom - top : right - left;
    const inLine = Math.ceil(counts[name] / lines);
    const along = Math.min((length - 2 * PAD) / inLine, across * 1.12);
    if (along < least) return false;
    const reach = along * inLine + 2 * PAD;
    // Centred along its side.
    const shift = (length - reach) / 2;
    const shape = { isColumn, lines, along, across };
    if (side === 'top') [plan[name], top] = [{ ...shape, x: left + shift, y: top, width: reach, height: size }, top + size + GAP];
    if (side === 'bottom') [plan[name], bottom] = [{ ...shape, x: left + shift, y: bottom - size, width: reach, height: size }, bottom - size - GAP];
    if (side === 'start') [plan[name], left] = [{ ...shape, x: left, y: top + shift, width: size, height: reach }, left + size + GAP];
    if (side === 'end') [plan[name], right] = [{ ...shape, x: right - size, y: top + shift, width: size, height: reach }, right - size - GAP];
    return true;
  };
  // What lies above and below reaches from side to side. What stands at the sides takes the rest.
  const isRow = ({ side }: Wish) => side === 'top' || side === 'bottom';
  if (![...shelves.filter(isRow), ...shelves.filter((wish) => !isRow(wish))].every(place)) return null;

  const [roomX, roomY] = [right - left, bottom - top];
  if (roomX < 120 || roomY < 100) return null;
  const sheetWidth = aspect ? Math.min(roomX, roomY * aspect) : roomX;
  const sheetHeight = aspect ? sheetWidth / aspect : roomY;
  const sheet = {
    x: Math.round(left + (roomX - sheetWidth) / 2),
    y: Math.round(top + (roomY - sheetHeight) / 2),
    width: Math.round(sheetWidth),
    height: Math.round(sheetHeight),
  };
  return { sheet, tray: plan.tray!, tools: plan.tools ?? null, buttons: plan.buttons! };
}
