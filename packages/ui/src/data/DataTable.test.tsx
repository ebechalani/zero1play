// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataTable, type Column, type DataTableProps } from './DataTable.tsx';

afterEach(cleanup);

interface Row {
  id: string;
  name: string;
  uses: number | null;
}
const ROWS: Row[] = [
  { id: 'a', name: 'Éléphant', uses: 3 },
  { id: 'b', name: 'item 10', uses: null },
  { id: 'c', name: 'item 9', uses: 12 },
  { id: 'd', name: 'Apple', uses: 5 },
];
const COLUMNS: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortBy: (row) => row.name },
  { id: 'uses', header: 'Uses', cell: (row) => row.uses ?? 'never', sortBy: (row) => row.uses },
  { id: 'note', header: 'Note', cell: () => <a href="#note">Read</a> },
];

function Table(props: Partial<DataTableProps<Row>>) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  return (
    <DataTable
      label="Pictures"
      columns={COLUMNS}
      rows={ROWS}
      rowId={(row) => row.id}
      rowName={(row) => row.name}
      selected={selected}
      onSelect={setSelected}
      {...props}
    />
  );
}
const names = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[1].textContent);
const box = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name });
const chosen = () => ROWS.filter((row) => box(`Select ${row.name}`).checked).map((row) => row.id).join('');

describe('DataTable', () => {
  it('sorts like a person would, in both directions', () => {
    const onSort = vi.fn();
    render(<Table onSort={onSort} />);
    expect(names()).toEqual(['Éléphant', 'item 10', 'item 9', 'Apple']);
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(names()).toEqual(['Apple', 'Éléphant', 'item 9', 'item 10']);
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort')).toBe('ascending');
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(names()).toEqual(['item 10', 'item 9', 'Éléphant', 'Apple']);
    expect(onSort).toHaveBeenLastCalledWith({ column: 'name', descending: true });
  });

  it('keeps rows without a value at the end', () => {
    render(<Table />);
    const uses = screen.getByRole('button', { name: 'Uses' });
    fireEvent.click(uses);
    expect(names()).toEqual(['Éléphant', 'Apple', 'item 9', 'item 10']);
    fireEvent.click(uses);
    expect(names()).toEqual(['item 9', 'Apple', 'Éléphant', 'item 10']);
    expect(screen.queryByRole('button', { name: 'Note' })).toBeNull();
  });

  it('chooses one row, all rows, and shows when only some are chosen', () => {
    render(<Table selectionActions={<button type="button">Publish</button>} />);
    fireEvent.click(box('Select item 9'));
    expect(box('Select all').indeterminate).toBe(true);
    expect(screen.getByText('1 selected')).toBeTruthy();
    fireEvent.click(box('Select all'));
    expect(chosen()).toBe('abcd');
    expect(box('Select all').checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(chosen()).toBe('');
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
  });

  it('chooses a range with Shift, in the order on screen', () => {
    render(<Table defaultSort={{ column: 'name', descending: false }} />);
    fireEvent.click(box('Select Éléphant'));
    fireEvent.click(box('Select item 10'), { shiftKey: true });
    expect(chosen()).toBe('abc');
  });

  it('opens a row from its first cell or with a click anywhere, but not through a link in it', () => {
    const onOpen = vi.fn();
    render(<Table onOpen={onOpen} />);
    fireEvent.click(screen.getByRole('button', { name: 'Apple' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    const row = screen.getAllByRole('row')[1];
    fireEvent.click(within(row).getByText('3'));
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenLastCalledWith(ROWS[0]);
    fireEvent.click(within(row).getByRole('link'));
    fireEvent.click(within(row).getByRole('checkbox'));
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('says when there is nothing, and holds the place while loading', () => {
    const { rerender } = render(<Table rows={[]} />);
    expect(screen.getByText('Nothing here yet')).toBeTruthy();
    rerender(<Table rows={[]} loading />);
    expect(screen.queryByText('Nothing here yet')).toBeNull();
    expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true');
  });
});
