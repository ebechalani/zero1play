import { memo, useEffect, useRef, type ClipboardEvent, type CSSProperties, type FocusEvent, type KeyboardEvent } from 'react';
import { useStore } from 'zustand';
import { LANG_INFO, LANGS, type Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { StatusBadge } from '../../parts/StatusBadge.tsx';
import { S as K } from '../../parts/strings.ts';
import { useCategoryName } from './CategoryField.tsx';
import { CategorySelect } from './CategorySelect.tsx';
import type { Edits } from './edits.ts';
import type { Thing } from './find.ts';
import { planPaste } from './paste.ts';
import { shelf } from './shelf.ts';
import { P, S } from './strings.ts';
import { Look } from './Tiles.tsx';
import { FileNote, hasNote } from './upload/FileNote.tsx';
import type { Upload } from './upload/uploads.ts';
import type { Selection } from './useSelection.ts';
import { useStandStill } from './useStandStill.ts';

interface NamesTableProps {
  things: readonly Thing[];
  /** How many of them are on the page already. The rest follows when somebody scrolls. */
  count: number;
  selection: Selection;
  /** The one that was opened last. It has the focus when somebody comes back. */
  start: string | null;
  edits: Edits;
  /** The files that new things came from. What is worth knowing about them stands below the names. */
  files?: ReadonlyMap<string, Upload>;
}

/** The columns that can be reached with the arrow keys. */
const COLUMNS = ['tick', 'open', ...LANGS, 'category'] as const;
type Column = (typeof COLUMNS)[number];
const isLang = (column: string): column is Lang => (LANGS as readonly string[]).includes(column);
const cellId = (row: number, column: Column) => `${row}:${column}`;

/**
 * Names in three languages, typed one after another. It behaves like a spreadsheet: Enter
 * goes down, Tab goes on, arrows go everywhere, and copied cells can be pasted.
 */
export function NamesTable({ things, count, selection, start, edits, files }: NamesTableProps) {
  const { t, tn, dir } = useLocale();
  const toast = useToast();
  const table = useRef<HTMLTableElement>(null);
  useStandStill(table);
  /** The text of a cell before it was changed, for Escape. */
  const before = useRef('');
  /** Enter goes back to the column in which somebody began to press Tab. */
  const home = useRef<Lang | null>(null);

  const cellAt = (row: number, column: Column) => table.current?.querySelector<HTMLElement>(`[data-cell="${cellId(row, column)}"]`);
  useEffect(() => {
    if (start) cellAt(things.findIndex(({ id }) => id === start), 'open')?.focus({ preventScroll: true });
  }, []);

  const go = (row: number, column: Column) => {
    const cell = cellAt(row, column);
    if (!cell) return false;
    cell.focus();
    if (cell instanceof HTMLInputElement && isLang(column)) cell.select();
    cell.closest('tr')!.scrollIntoView({ block: 'nearest' });
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const cell = (event.target as Element).closest<HTMLElement>('[data-cell]');
    if (!cell || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const [rowText, column] = cell.dataset.cell!.split(':') as [string, Column];
    const row = Number(rowText);
    const isName = cell instanceof HTMLInputElement && isLang(column);
    const isSelect = cell instanceof HTMLSelectElement;
    let moved = false;
    if (event.key === 'Tab' && isName) {
      home.current ??= column;
      return;
    }
    if (event.key === 'Enter' && isName) {
      const step = event.shiftKey ? -1 : 1;
      moved = go(row + step, step > 0 ? (home.current ?? column) : column);
      home.current = null;
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !isSelect) {
      moved = go(row + (event.key === 'ArrowDown' ? 1 : -1), column);
      home.current = null;
    } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.shiftKey) {
      if (isName && !isAtEdge(cell, event.key)) return;
      const step = (event.key === 'ArrowRight') === (dir === 'ltr') ? 1 : -1;
      const next = COLUMNS[COLUMNS.indexOf(column) + step];
      moved = next !== undefined && go(row, next);
      home.current = null;
    } else if (event.key === 'Escape' && isName) {
      edits.write([{ id: things[row].id, lang: column, text: before.current }]);
      requestAnimationFrame(() => cell.select());
      moved = true;
    } else if (event.key === 'Escape' && selection.chosen.size > 0) {
      selection.set([]);
      moved = true;
    }
    if (moved || (event.key === 'Enter' && isName)) event.preventDefault();
  };

  const onPaste = (event: ClipboardEvent) => {
    const cell = (event.target as Element).closest<HTMLElement>('[data-cell]');
    const text = event.clipboardData.getData('text/plain');
    const [row, column] = cell?.dataset.cell?.split(':') ?? [];
    // One word goes where the cursor is, like everywhere.
    if (!isLang(column ?? '') || !/[\t\r\n]/.test(text)) return;
    event.preventDefault();
    const { names, tooMany } = planPaste(text, { row: Number(row), lang: column as Lang }, things.length);
    const next = names.map(({ row: at, lang, text: name }) => ({ id: things[at].id, lang, text: name }));
    const { typed } = edits.getState();
    const old = names.map(({ row: at, lang }) => ({ id: things[at].id, lang, text: typed.get(things[at].id)?.[lang] ?? things[at].data.name[lang] ?? '' }));
    edits.write(next);
    toast[tooMany > 0 ? 'warning' : 'success'](tn(P.pasted, next.length), {
      message: tooMany > 0 ? t(S.notPasted) : undefined,
      action: next.length > 0 ? { label: t(S.undo), onAction: () => edits.write(old) } : undefined,
      duration: 12_000,
    });
  };

  const chosen = things.filter(({ id }) => selection.chosen.has(id)).length;
  const placeOf = useCategoryName();
  return (
    <div className="library-names-place">
      <table
        ref={table}
        className="library-names"
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={(event: FocusEvent) => {
          if (event.target instanceof HTMLInputElement) before.current = event.target.value;
        }}
        onPointerDown={() => (home.current = null)}
        // Leaving the table is a good moment to save.
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && void edits.save()}
      >
        <thead>
          <tr>
            <th scope="col">
              <input
                type="checkbox"
                className="z1-check"
                aria-label={t(S.chooseAll)}
                checked={chosen > 0 && chosen === things.length}
                ref={(box) => {
                  if (box) box.indeterminate = chosen > 0 && chosen < things.length;
                }}
                onChange={(event) => selection.set(event.target.checked ? things.map(({ id }) => id) : [])}
              />
            </th>
            <th scope="col">
              <span className="sr-only">{t(S.picture)}</span>
            </th>
            {LANGS.map((lang) => (
              <th key={lang} scope="col" lang={lang} dir={LANG_INFO[lang].dir}>
                {LANG_INFO[lang].nativeName}
              </th>
            ))}
            <th scope="col">{t(S.category)}</th>
            <th scope="col">
              <span>{t(K.status)}</span>
            </th>
          </tr>
        </thead>
        {things.slice(0, count).map((thing, row) => (
          <Row key={thing.id} thing={thing} row={row} isChosen={selection.chosen.has(thing.id)} place={placeOf(thing.data)} onTick={selection.toggle} edits={edits} upload={files?.get(thing.id)} />
        ))}
      </table>
    </div>
  );
}

/** The arrow leaves the cell when there is nothing more to go through on that side, or when everything is selected. */
function isAtEdge(input: HTMLInputElement, key: string): boolean {
  const { selectionStart, selectionEnd, value, dir } = input;
  if (selectionStart === 0 && selectionEnd === value.length) return true;
  if (selectionStart !== selectionEnd) return false;
  const isTowardsEnd = (key === 'ArrowRight') === (dir !== 'rtl');
  return selectionStart === (isTowardsEnd ? value.length : 0);
}

interface RowProps {
  thing: Thing;
  row: number;
  isChosen: boolean;
  /** The name of its category, or null when it has none. */
  place: string | null;
  onTick: Selection['toggle'];
  edits: Edits;
  upload: Upload | undefined;
}

const Row = memo(function Row({ thing, row, isChosen, place, onTick, edits, upload }: RowProps) {
  const { t } = useLocale();
  const { id, data, status } = thing;
  const typed = useStore(edits, (state) => state.typed.get(id));
  const name = t({ ...data.name, ...typed }) || id;
  // Tab goes from name to name. Everything else in a row is reached with the arrows.
  return (
    <tbody data-chosen={isChosen || undefined}>
      <tr>
        <td>
          <input
            type="checkbox"
            className="z1-check"
            tabIndex={-1}
            data-cell={cellId(row, 'tick')}
            aria-label={t(S.choose, { name })}
            checked={isChosen}
            onChange={(event) => onTick(id, (event.nativeEvent as MouseEvent).shiftKey)}
          />
        </td>
        <td>
          <a href={`#/library/${encodeURIComponent(id)}`} tabIndex={-1} data-cell={cellId(row, 'open')} data-status={status} title={t(K[status])} aria-label={t(S.openOne, { name })} onClick={() => (shelf.last = id)}>
            <Look resource={data} />
          </a>
        </td>
        {LANGS.map((lang) => (
          <NameCell key={lang} lang={lang} cell={cellId(row, lang)} value={typed?.[lang] ?? data.name[lang] ?? ''} thing={name} onType={(text) => edits.write([{ id, lang, text }])} />
        ))}
        <td>
          <CategorySelect thing={thing} place={place} cell={cellId(row, 'category')} name={name} />
        </td>
        <td>
          <StatusBadge status={status} />
        </td>
      </tr>
      {upload && hasNote(upload, data) && (
        <tr className="library-names-note">
          <td colSpan={2} />
          <td colSpan={5}>
            <FileNote upload={upload} thing={thing} />
          </td>
        </tr>
      )}
    </tbody>
  );
});

function NameCell({ lang, cell, value, thing, onType }: { lang: Lang; cell: string; value: string; thing: string; onType(text: string): void }) {
  const { t } = useLocale();
  const { nativeName, dir } = LANG_INFO[lang];
  return (
    <td dir={dir} data-empty={!value.trim() || undefined} style={{ '--lang': `"${LANG_INFO[lang].shortName}"` } as CSSProperties}>
      <input
        type="text"
        data-cell={cell}
        lang={lang}
        dir={dir}
        maxLength={200}
        autoComplete="off"
        spellCheck
        aria-label={`${t(S.nameIn, { language: nativeName })}: ${thing}`}
        value={value}
        onChange={(event) => onType(event.target.value)}
      />
    </td>
  );
}
