// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LocaleProvider } from '@zero1/i18n';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { moved, SortableList } from './SortableList.tsx';

afterEach(cleanup);

it('moves an entry to its new place', () => {
  expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  expect(moved(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
});

function Fruits() {
  const [items, setItems] = useState(['apple', 'pear', 'plum']);
  return (
    <LocaleProvider lang="en">
      <SortableList items={items} keyOf={(item) => item} nameOf={(item) => item} onMove={(from, to) => setItems(moved(items, from, to))}>
        {(item, _index, handle) => (
          <div>
            {handle}
            <b>{item}</b>
          </div>
        )}
      </SortableList>
    </LocaleProvider>
  );
}
const order = () => screen.getAllByRole('listitem').map((item) => item.querySelector('b')!.textContent);
const handleOf = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('a list with the keyboard', () => {
  it('moves entries with the arrow keys, keeps the focus and says what happened', () => {
    render(<Fruits />);
    handleOf('apple').focus();
    fireEvent.keyDown(handleOf('apple'), { key: 'ArrowDown' });
    expect(order()).toEqual(['pear', 'apple', 'plum']);
    expect(document.activeElement).toBe(handleOf('apple'));
    expect(screen.getByRole('status').textContent).toBe('"apple" is now number 2 of 3');
    fireEvent.keyDown(handleOf('apple'), { key: 'ArrowDown' });
    fireEvent.keyDown(handleOf('apple'), { key: 'ArrowDown' });
    expect(order()).toEqual(['pear', 'plum', 'apple']);
    fireEvent.keyDown(handleOf('pear'), { key: 'ArrowUp' });
    expect(order()).toEqual(['pear', 'plum', 'apple']);
  });
});

describe('a list with the pointer', () => {
  it('drops an entry where it was dragged', () => {
    render(<Fruits />);
    // Rows of 40 pixels with 10 between them.
    for (const [index, item] of screen.getAllByRole('listitem').entries()) {
      item.getBoundingClientRect = () => ({ top: index * 50, height: 40, bottom: index * 50 + 40 }) as DOMRect;
    }
    const handle = handleOf('apple');
    handle.setPointerCapture = () => {};
    fireEvent.pointerDown(handle, { button: 0, clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 75, pointerId: 1 });
    // The others make room while it is in the air.
    expect(screen.getAllByRole('listitem').map((item) => item.style.transform)).toEqual(['translateY(55px)', 'translateY(-50px)', 'translateY(0px)']);
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(order()).toEqual(['pear', 'apple', 'plum']);
  });
});
