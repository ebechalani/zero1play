// A curriculum that exists already, in a spreadsheet or in a document. Every column holds a
// level, or the same entry in another language. In a document the indentation is the level.
import { CURRICULUM_LEVELS, LANGS, searchKey, type Lang } from '@zero1/core';
import { FILLERS } from '@zero1/core/magic/vocabulary.ts';
import { tokenize, variants } from '@zero1/core/magic/words.ts';
import { readCells } from '../library/paste.ts';
import { levelsBelow, rank, usualLevel, type Entry, type Level } from './tree.ts';

/** What is in a column: a level, the entry before it in another language, notes about it, or nothing of interest. */
export type Column = Level | Lang | 'notes' | '';
export const isLevel = (column: Column): column is Level => (CURRICULUM_LEVELS as readonly string[]).includes(column);

/* ---------- From text to cells ---------- */

/** "•", "-", "3.", "1.2" or "a)" at the beginning of a line. Word writes "o" for its second kind of dot. */
const MARK = /^([•◦▪‣·§*–—-]|o(?=\t)|[\d٠-٩]+[.)-]|\d+(?:\.\d+)+[.)]?|\p{L}[.)-])[\t ]+/u;
/** Marks of the same kind stand equally deep: all dots, or all numbers with two parts. */
const kindOf = (mark: string) => (/\d|[٠-٩]/.test(mark) ? `${mark.split(/[.)-]/).filter(Boolean).length} numbers` : /\p{L}[.)-]/u.test(mark) ? 'letter' : mark);

/** How deep lines are that stand equally far from the edge, or begin with the same kind of mark. */
function depthsOf(places: readonly (number | string)[]): number[] {
  const open: (number | string)[] = [];
  return places.map((place) => {
    const at = open.indexOf(place);
    if (at >= 0) open.length = at + 1;
    else {
      while (typeof place === 'number' && open.length > 0 && (open.at(-1) as number) > place) open.pop();
      open.push(place);
    }
    return open.length - 1;
  });
}

/** Rows of a spreadsheet stay rows. In a document, every line is an entry of its own, and its cell stands as far to the right as it is deep. */
export function readRows(text: string): string[][] {
  const lines = text.replaceAll('\u00a0', ' ').split(/\r\n?|\n/).filter((line) => line.trim());
  const parts = lines.map((line) => {
    const [indent] = /^[\t ]*/.exec(line)!;
    const [all = '', mark = ''] = MARK.exec(line.slice(indent.length)) ?? [];
    return { width: indent.replaceAll('\t', '    ').length, kind: mark && kindOf(mark), text: line.slice(indent.length + all.length).trim() };
  });
  if (parts.some((part) => part.text.includes('\t'))) return readCells(text).filter((row) => row.some(Boolean));
  const isFlat = parts.every(({ width }) => width === parts[0].width);
  const depths = depthsOf(parts.map(({ width, kind }) => (isFlat ? kind : width)));
  return parts.map((part, i) => [...Array<string>(depths[i]).fill(''), part.text.replace(/\s+/g, ' ')]);
}

/* ---------- What the columns hold ---------- */

type Word = Level | Lang | 'notes' | 'name';
/** In English, French and Arabic. */
const WORDS: Record<Word, [en: string, fr: string, ar: string]> = {
  curriculum: ['curriculum program programme', 'programme curriculum', 'منهاج منهج'],
  grade: ['grade class year', 'classe niveau année section', 'صف مرحلة'],
  term: ['term semester trimester', 'trimestre semestre période', 'فصل'],
  unit: ['unit module chapter theme topic', 'unité module chapitre thème', 'وحدة محور'],
  lesson: ['lesson session', 'leçon session séance', 'درس حصة'],
  objective: ['objective goal aim outcome', 'objectif', 'هدف أهداف'],
  competency: ['competency competence skill', 'compétence', 'كفاية كفايات كفاءة مهارة مهارات'],
  notes: ['note remark comment', 'note remarque commentaire', 'ملاحظة ملاحظات'],
  en: ['en english', 'anglais', 'إنجليزي إنجليزية إنكليزي إنكليزية'],
  fr: ['fr french', 'français', 'فرنسي فرنسية'],
  ar: ['ar arabic', 'arabe', 'عربي عربية'],
  // These say nothing on their own.
  name: ['name title learning', 'nom titre de d la le l apprentissage', 'اسم عنوان تعلم تعليمي دراسي دراسية'],
};
const MEANINGS = new Map<string, { meaning: Word; langs: Lang[] }>();
for (const [meaning, texts] of Object.entries(WORDS)) {
  texts.forEach((words, i) => {
    for (const word of words.split(' ')) {
      const key = searchKey(word);
      MEANINGS.set(key, { meaning: meaning as Word, langs: [...(MEANINGS.get(key)?.langs ?? []), LANGS[i]] });
    }
  });
}

/** What the heading of a column says. */
interface Heading {
  level?: Level;
  /** "Objectives (FR)" */
  lang?: Lang;
  isNotes: boolean;
  /** The language that the heading is written in, when its word exists in only one. */
  own?: Lang;
}

function headingOf(cell: string): Heading | null {
  const found = tokenize(cell).map(({ key }) => variants(key).map((form) => MEANINGS.get(form)).find(Boolean));
  if (found.length === 0 || found.includes(undefined)) return null;
  const level = found.find((one) => isLevel(one!.meaning as Column));
  const lang = found.findLast((one) => LANGS.includes(one!.meaning as Lang))?.meaning as Lang | undefined;
  const isNotes = found.some((one) => one!.meaning === 'notes');
  return level || lang || isNotes ? { level: level?.meaning as Level | undefined, lang, isNotes, own: level?.langs.length === 1 ? level.langs[0] : undefined } : null;
}

const isArabic = (text: string) => (text.match(/[\u0600-\u06FF]/g)?.length ?? 0) > (text.match(/\p{Script=Latin}/gu)?.length ?? 0);

/** The language that most of a text is written in. Without a hint it is the one of whoever pastes it. */
export function languageOf(text: string, own: Lang): Lang {
  if (isArabic(text)) return 'ar';
  const keys = tokenize(text).map(({ key }) => key);
  const [en, fr] = (['en', 'fr'] as const).map((lang) => keys.filter((key) => FILLERS[lang].has(key)).length);
  return en === fr ? (own === 'ar' ? 'en' : own) : en > fr ? 'en' : 'fr';
}

export interface Reading {
  columns: Column[];
  /** The language of the columns that hold a level. */
  lang: Lang;
  /** The rows without their headings. */
  rows: string[][];
}

/** What the columns probably hold. Whoever pastes them sees it and can correct it. */
export function readColumns(cells: readonly string[][], parent: Entry, own: Lang): Reading {
  const width = Math.max(0, ...cells.map((row) => row.length));
  const headings = Array.from({ length: width }, (_, i) => headingOf(cells[0][i] ?? ''));
  const hasHeadings = cells.length > 1 && headings.filter(Boolean).length > cells[0].filter(Boolean).length / 2;
  const rows = hasHeadings ? cells.slice(1) : [...cells];
  const texts = Array.from({ length: width }, (_, i) => rows.map((row) => row[i] ?? '').filter(Boolean));
  return { ...(hasHeadings ? columnsBelow(headings, texts, parent, own) : columnsOf(texts, parent, own, rows.length)), rows };
}

type Columns = Pick<Reading, 'columns' | 'lang'>;
/** The filled cells of every column. */
type Filled = readonly (readonly string[])[];

/** Headings say what is below them. */
function columnsBelow(headings: readonly (Heading | null)[], texts: Filled, parent: Entry, own: Lang): Columns {
  /** "Unit, Unité, الوحدة": every heading is written in the language of its column. */
  const areTranslated = headings.some((heading, i) => heading?.level && heading.level === headings[i - 1]?.level && heading.own !== headings[i - 1]?.own);
  const named = headings.map((heading) => heading?.lang ?? (areTranslated ? heading?.own : undefined));
  const plain = texts.filter((_, i) => headings[i]?.level && !named[i]).flat().join('\n');
  // Where "Lesson" stands beside "Lesson (FR)", it is not French.
  const guess = [languageOf(plain, own), ...LANGS].find((lang) => !named.includes(lang) && (lang === 'ar') === isArabic(plain));
  const lang = named[headings.findIndex((heading) => heading?.level)] ?? guess ?? own;

  const levels = levelsBelow(parent);
  let last: Level | '' = '';
  const columns = headings.map((heading, i): Column => {
    const level: Level | '' = heading?.level ?? (last || usualLevel(parent) || '');
    if (!heading || (heading.level && !levels.includes(heading.level))) return '';
    if (heading.isNotes) return last && 'notes';
    const other = named[i] ?? languageOf(texts[i].join('\n'), lang);
    if (level === last && other !== lang) return other;
    return (last = level);
  });
  return { columns, lang };
}

/** Without headings the columns are the next levels, one after the other. */
function columnsOf(texts: Filled, parent: Entry, own: Lang, count: number): Columns {
  const width = texts.length;
  const first = usualLevel(parent);
  const areArabic = texts.map((text) => isArabic(text.join()));
  /** "cow, vache, بقرة": every row is one entry, and nothing in the first column comes twice. */
  const isOneEntry = width <= LANGS.length && new Set(areArabic).size > 1 && texts.every((text) => text.length === count) && new Set(texts[0]).size === count;
  let next = first ? rank(first) : CURRICULUM_LEVELS.length;
  let lang: Lang | undefined;
  let taken: Lang[] = [];
  const columns = texts.map((text, i): Column => {
    if (text.length === 0 || (width > 1 && text.every((cell) => /^[\d٠-٩.)]+$/.test(cell)))) return '';
    if (lang && (isOneEntry || areArabic[i] !== (lang === 'ar'))) {
      const other = [languageOf(text.join('\n'), own), ...LANGS].find((one) => !taken.includes(one) && (one === 'ar') === areArabic[i]);
      if (other) taken.push(other);
      return other ?? '';
    }
    lang ??= isOneEntry ? languageOf(text.join('\n'), width > 2 ? 'en' : own) : languageOf(texts.filter((_, j) => areArabic[j] === areArabic[i]).flat().join('\n'), own);
    taken = [lang];
    return CURRICULUM_LEVELS[next++] ?? '';
  });
  return { columns, lang: lang ?? own };
}

/** Somebody corrects a column. The levels after it move along, so that one correction is mostly enough. */
export function withColumn(columns: readonly Column[], at: number, to: Column): Column[] {
  const before = columns[at];
  const by = isLevel(before) && isLevel(to) ? rank(to) - rank(before) : 0;
  return columns.map((column, i) => (i === at ? to : i > at && isLevel(column) ? (CURRICULUM_LEVELS[rank(column) + by] ?? '') : column));
}
