import type { Locale } from '@zero1/i18n';
import { crayonSvg, potSvg } from './drawings.ts';
import { COLOR_NAMES } from './names.ts';
import { type ColorId } from './palette.ts';
import type { Thing } from './Table.tsx';

/** The smallest hands take pots with a lot of paint, the others crayons. */
export const trayKindFor = (difficulty: number) => (difficulty === 1 ? 'pots' : 'crayons');

export function colorThings(colors: readonly ColorId[], taken: ColorId | null, difficulty: number, t: Locale['t'], onTake: (color: ColorId) => void): Thing[] {
  return colors.map((id) => ({
    id,
    label: t(COLOR_NAMES[id]),
    look: difficulty === 1 ? potSvg(id) : crayonSvg(id),
    isTaken: id === taken,
    onTake: () => onTake(id),
  }));
}
