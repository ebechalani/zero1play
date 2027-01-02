// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Dialog, Menu, type MenuEntry } from '../index.ts';

afterEach(cleanup);

function openMenu(extra: MenuEntry[] = [], keyboard = true) {
  const onSelect = vi.fn();
  render(
    <Menu
      label="Actions"
      trigger={<Button>More</Button>}
      entries={[
        { label: 'Edit', onSelect: () => onSelect('edit') },
        { label: 'Export', onSelect: () => onSelect('export') },
        { label: 'Éteindre', disabled: true, onSelect: () => onSelect('off') },
        'line',
        false,
        { label: 'Delete', danger: true, onSelect: () => onSelect('delete') },
        ...extra,
      ]}
    />,
  );
  const trigger = screen.getByRole('button', { name: 'More' });
  trigger.focus();
  fireEvent.click(trigger, { detail: keyboard ? 0 : 1 });
  return { onSelect, trigger };
}
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const focused = () => document.activeElement?.textContent;

describe('Menu', () => {
  it('opens from the keyboard on the first item, and with the mouse on none', () => {
    const { trigger } = openMenu();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(focused()).toBe('Edit');
    cleanup();
    openMenu([], false);
    expect(document.activeElement).toBe(screen.getByRole('menu', { name: 'Actions' }));
  });

  it('moves with the arrow keys, wraps around and skips what is disabled', () => {
    openMenu();
    press('ArrowDown');
    expect(focused()).toBe('Export');
    press('ArrowDown');
    expect(focused()).toBe('Delete');
    press('ArrowDown');
    expect(focused()).toBe('Edit');
    press('ArrowUp');
    expect(focused()).toBe('Delete');
    press('Home');
    expect(focused()).toBe('Edit');
  });

  it('keeps its place while it is scrolled itself, and follows its button when the page is', () => {
    const { trigger } = openMenu();
    const look = vi.spyOn(trigger, 'getBoundingClientRect');
    fireEvent.scroll(screen.getByRole('menu'));
    expect(look).not.toHaveBeenCalled();
    fireEvent.scroll(document);
    expect(look).toHaveBeenCalled();
  });

  it('jumps to an item by typing, without minding accents', () => {
    openMenu([{ label: 'Étoiles', onSelect() {} }]);
    press('e');
    expect(focused()).toBe('Export');
    press('t');
    expect(focused()).toBe('Étoiles');
  });

  it('runs an action, closes and gives the focus back first', () => {
    const { onSelect, trigger } = openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
    expect(onSelect).toHaveBeenCalledWith('export');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes with Escape and with a press outside', () => {
    const { trigger } = openMenu();
    press('Escape');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('shows options that are on', () => {
    openMenu([{ label: 'Show words', checked: true, onSelect() {} }]);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Show words' }).getAttribute('aria-checked')).toBe('true');
  });

  it('lives inside the dialog of its button, and Escape closes only the menu', () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="Pictures" onClose={onClose}>
        <Menu label="Sort" trigger={<Button>Order</Button>} entries={[{ label: 'By name', onSelect() {} }]} />
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Order' }));
    expect(screen.getByRole('dialog').contains(screen.getByRole('menu'))).toBe(true);
    press('Escape');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });
});
