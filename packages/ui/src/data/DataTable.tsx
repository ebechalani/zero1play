import { useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { IconButton } from '../actions/IconButton.tsx';
import { cx } from '../lib/cx.ts';
import { S, SELECTED } from '../strings.ts';
import { EmptyState } from './EmptyState.tsx';
import { Skeleton } from './Skeleton.tsx';

export interface Column<Row> {
  id: string;
  header: string;
  cell(row: Row): ReactNode;
  /** The value to sort by. A column without it cannot be sorted. */
  sortBy?(row: Row): string | number | null | undefined;
  align?: 'start' | 'center' | 'end';
  /** Any CSS width, such as `12rem`. Narrow tables ignore it. */
  width?: string;
  /** Leaves the column out when the table is narrower than 34rem (`narrow`) or 52rem (`medium`). */
  hideOn?: 'narrow' | 'medium';
}

export interface Sort {
  column: string;
  descending: boolean;
}

export interface DataTableProps<Row> {
  /** Name of the table for screen readers. */
  label: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowId(row: Row): string;
  /** What a row is called when a screen reader selects it. */
  rowName(row: Row): string;
  /** Ids of the chosen rows. Together with `onSelect` it adds check boxes. Shift selects a range. */
  selected?: ReadonlySet<string>;
  onSelect?(ids: ReadonlySet<string>): void;
  /** Buttons for the chosen rows. They cover the header while something is chosen. */
  selectionActions?: ReactNode;
  /** Opens a row by clicking it, or with the keyboard from its first cell. */
  onOpen?(row: Row): void;
  /** Buttons at the end of a row. */
  rowActions?(row: Row): ReactNode;
  /** The order it starts with. Without it the rows stay as they come. */
  defaultSort?: Sort;
  /** Called when somebody clicks a header, to remember the order. */
  onSort?(sort: Sort): void;
  loading?: boolean;
  /** Shown instead of rows when there are none. */
  empty?: ReactNode;
  /** Lower rows for long lists. */
  dense?: boolean;
  className?: string;
}

/** A table to sort, choose and open rows. Give it a height and it scrolls below its header. */
export function DataTable<Row>(props: DataTableProps<Row>) {
  const { label, columns, rows, rowId, rowName, selected, onSelect, selectionActions, onOpen, rowActions, defaultSort, onSort } = props;
  const { loading = false, empty, dense = false, className } = props;
  const { t, tn, n, lang } = useLocale();
  const [sort, setSort] = useState(defaultSort);
  const lastChosen = useRef<string>(undefined);

  const sorted = useMemo(() => {
    const sortBy = columns.find((column) => column.id === sort?.column)?.sortBy;
    if (!sort || !sortBy) return rows;
    const { compare } = new Intl.Collator(lang, { numeric: true, sensitivity: 'base' });
    return rows.toSorted((a, b) => {
      const [x, y] = [sortBy(a), sortBy(b)];
      // Rows without a value stay at the end, whatever the direction.
      if (x === y) return 0;
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      const order = typeof x === 'number' && typeof y === 'number' ? x - y : compare(String(x), String(y));
      return sort.descending ? -order : order;
    });
  }, [rows, columns, sort, lang]);

  const choosable = selected !== undefined && onSelect !== undefined;
  const chosenHere = choosable ? sorted.filter((row) => selected.has(rowId(row))).length : 0;
  const columnCount = columns.length + (choosable ? 1 : 0) + (rowActions ? 1 : 0);

  const sortOn = (column: string) => {
    const next = { column, descending: sort?.column === column && !sort.descending };
    setSort(next);
    onSort?.(next);
  };

  const choose = (event: ChangeEvent<HTMLInputElement>, id: string) => {
    const ids = sorted.map(rowId);
    const next = new Set(selected);
    const from = (event.nativeEvent as unknown as MouseEvent).shiftKey && lastChosen.current ? ids.indexOf(lastChosen.current) : -1;
    const to = ids.indexOf(id);
    const range = from === -1 ? [id] : ids.slice(Math.min(from, to), Math.max(from, to) + 1);
    for (const one of range) {
      if (event.target.checked) next.add(one);
      else next.delete(one);
    }
    lastChosen.current = id;
    onSelect?.(next);
  };

  const chooseAll = () => {
    const next = new Set(selected);
    const all = chosenHere === sorted.length;
    for (const row of sorted) {
      if (all) next.delete(rowId(row));
      else next.add(rowId(row));
    }
    onSelect?.(next);
  };

  const openOnClick = (event: MouseEvent<HTMLTableRowElement>, row: Row) => {
    const target = event.target as Element;
    // Menus of a row live elsewhere in the page but still report their clicks here.
    if (!event.currentTarget.contains(target) || target.closest('button, a, input, label') || window.getSelection()?.toString()) return;
    onOpen?.(row);
  };

  return (
    <div className={cx('z1-table', className)} data-dense={dense || undefined}>
      <div className="z1-table-scroll">
        <table aria-label={label} aria-busy={loading || undefined}>
          <thead>
            <tr>
              {choosable && (
                <th className="z1-table-choose">
                  <input
                    type="checkbox"
                    className="z1-check"
                    aria-label={t(S.selectAll)}
                    checked={chosenHere > 0 && chosenHere === sorted.length}
                    ref={(box) => {
                      if (box) box.indeterminate = chosenHere > 0 && chosenHere < sorted.length;
                    }}
                    disabled={sorted.length === 0}
                    onChange={chooseAll}
                  />
                </th>
              )}
              {columns.map((column) => {
                const active = sort?.column === column.id;
                const direction = active ? (sort.descending ? 'descending' : 'ascending') : 'none';
                return (
                  <th
                    key={column.id}
                    scope="col"
                    data-align={column.align}
                    data-hide={column.hideOn}
                    style={{ '--width': column.width } as CSSProperties}
                    aria-sort={column.sortBy ? direction : undefined}
                  >
                    {column.sortBy ? (
                      <button type="button" className="z1-table-sort" data-sort={direction} onClick={() => sortOn(column.id)}>
                        {column.header}
                        <Icon name="arrow-up" />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowActions && (
                <th className="z1-table-actions">
                  <span className="sr-only">{t(S.actions)}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} aria-hidden>
                  {choosable && <td className="z1-table-choose" />}
                  {columns.map((column) => (
                    <td key={column.id} data-hide={column.hideOn}>
                      <Skeleton />
                    </td>
                  ))}
                  {rowActions && <td />}
                </tr>
              ))}
            {!loading &&
              sorted.map((row) => {
                const id = rowId(row);
                const chosen = selected?.has(id) ?? false;
                return (
                  <tr key={id} data-chosen={chosen || undefined} data-opens={onOpen ? '' : undefined} onClick={onOpen && ((event) => openOnClick(event, row))}>
                    {choosable && (
                      <td className="z1-table-choose">
                        <input
                          type="checkbox"
                          className="z1-check"
                          aria-label={t(S.selectRow, { name: rowName(row) })}
                          checked={chosen}
                          onChange={(event) => choose(event, id)}
                        />
                      </td>
                    )}
                    {columns.map((column, i) => (
                      <td key={column.id} data-align={column.align} data-hide={column.hideOn}>
                        {i === 0 && onOpen ? (
                          <button type="button" className="z1-table-open" onClick={() => onOpen(row)}>
                            {column.cell(row)}
                          </button>
                        ) : (
                          column.cell(row)
                        )}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="z1-table-actions">
                        <div>{rowActions(row)}</div>
                      </td>
                    )}
                  </tr>
                );
              })}
            {!loading && sorted.length === 0 && (
              <tr>
                <td colSpan={columnCount}>{empty ?? <EmptyState title={t(S.nothingYet)} />}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {choosable && chosenHere > 0 && selectionActions && (
        <div className="z1-table-selection">
          <strong aria-live="polite">
            <span aria-hidden className="z1-table-count">
              {n(chosenHere)}
            </span>
            <span className="z1-table-count-words">{tn(SELECTED, chosenHere)}</span>
          </strong>
          <IconButton size="sm" icon="close" label={t(S.clearSelection)} onClick={() => onSelect(new Set())} />
          <span className="z1-table-selection-actions">{selectionActions}</span>
        </div>
      )}
    </div>
  );
}
