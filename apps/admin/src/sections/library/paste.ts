// Names that come from a spreadsheet.
import { LANGS, searchKey, type Lang } from '@zero1/core';

/** Spreadsheets copy rows as lines and cells with tabs. Cells with a line break or a quote inside come in quotes. */
export function readCells(text: string): string[][] {
  const rows: string[][] = [[]];
  let rest = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  while (true) {
    const quoted = /^"((?:[^"]|"")*)"(?=\t|\n|$)/.exec(rest);
    const [whole, cell] = quoted ? [quoted[0], quoted[1].replaceAll('""', '"')] : [/^[^\t\n]*/.exec(rest)![0], undefined];
    rows.at(-1)!.push((cell ?? whole).replace(/\s+/g, ' ').trim());
    const next = rest[whole.length];
    if (next === undefined) return rows;
    if (next === '\n') rows.push([]);
    rest = rest.slice(whole.length + 1);
  }
}

const HEADINGS: Record<Lang, readonly string[]> = {
  en: ['en', 'english', 'anglais', 'الانجليزيه', 'الانكليزيه', 'انجليزي', 'انكليزي'],
  fr: ['fr', 'french', 'francais', 'الفرنسيه', 'فرنسي'],
  ar: ['ar', 'arabic', 'arabe', 'العربيه', 'عربي'],
};
const headingOf = (cell: string): Lang | null => LANGS.find((lang) => HEADINGS[lang].includes(searchKey(cell))) ?? null;

interface PastedName {
  /** Counted from the first row of the table. */
  row: number;
  lang: Lang;
  text: string;
}
interface Paste {
  names: PastedName[];
  /** Rows that had no place, because the table is shorter. */
  tooMany: number;
}

/**
 * Where the cells go: to the right and down from the place where somebody pastes. A first row
 * with the names of languages decides about the columns instead. Empty cells change nothing.
 */
export function planPaste(text: string, at: { row: number; lang: Lang }, rows: number): Paste {
  const cells = readCells(text);
  const headings = cells[0].map(headingOf);
  const known = headings.filter((lang) => lang !== null).length;
  const hasHeadings = cells.length > 1 && known > 0 && known >= cells[0].filter(Boolean).length / 2;
  const columns = hasHeadings ? headings : LANGS.slice(LANGS.indexOf(at.lang));
  const lines = hasHeadings ? cells.slice(1) : cells;
  const names = lines.flatMap((line, i) => line.flatMap((cell, column) => (cell && columns[column] ? [{ row: at.row + i, lang: columns[column], text: cell.slice(0, 200) }] : [])));
  const filled = lines.reduce((last, line, i) => (line.some(Boolean) ? i + 1 : last), 0);
  return { names: names.filter(({ row }) => row < rows), tooMany: Math.max(0, at.row + filled - rows) };
}
