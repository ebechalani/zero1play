import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { searchKey } from '@zero1/core';
import { Icon, type IconName } from '@zero1/art';
import { Kbd } from '../actions/Kbd.tsx';
import { extend, type Trigger } from '../lib/extend.ts';
import { Floating, type Align, type Side } from '../lib/Floating.tsx';

export interface MenuItem {
  label: string;
  icon?: IconName;
  /** A second, quieter line. */
  hint?: string;
  /** Keyboard shortcut, only shown. */
  keys?: string;
  danger?: boolean;
  disabled?: boolean;
  /** Shows a check mark in front, for options that are on or chosen. */
  checked?: boolean;
  onSelect(): void;
}
/** Items, headings and lines. Empty entries are skipped, so `canDelete && { … }` works. */
export type MenuEntry = MenuItem | { heading: string } | 'line' | false | null | undefined;

export interface MenuProps {
  /** The button that opens it. */
  trigger: Trigger;
  /** Name of the menu for screen readers. */
  label: string;
  entries: readonly MenuEntry[];
  side?: Side;
  align?: Align;
}

/** Typing the first letters jumps to an item. A pause starts a new word. */
const TYPING_PAUSE = 600;

/** A list of actions behind a button. */
export function Menu({ trigger, label, entries, side = 'bottom', align = 'start' }: MenuProps) {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [byKeyboard, setByKeyboard] = useState(false);
  const typed = useRef({ text: '', at: 0 });

  const open = (button: HTMLElement, keyboard: boolean) => {
    setByKeyboard(keyboard);
    setAnchor(button);
  };
  const close = () => {
    anchor?.focus({ preventScroll: true });
    setAnchor(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (index: number) => items.at(index % items.length)?.focus();
    if (event.key === 'ArrowDown') go(at + 1);
    else if (event.key === 'ArrowUp') go(at <= 0 ? -1 : at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(-1);
    else if (event.key === 'Escape' || event.key === 'Tab') close();
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey) {
      const fresh = event.timeStamp - typed.current.at > TYPING_PAUSE;
      const text = (fresh ? '' : typed.current.text) + searchKey(event.key);
      typed.current = { text, at: event.timeStamp };
      const names = items.map((item) => searchKey(item.textContent));
      // One letter moves on to the next match, several letters look for the whole word.
      const order = names.map((_, i) => (at + i + (text.length === 1 ? 1 : 0) + items.length) % items.length);
      const match = order.find((i) => names[i].startsWith(text));
      if (match !== undefined) go(match);
    } else return;
    event.preventDefault();
  };

  return (
    <>
      {extend(trigger, {
        'aria-haspopup': 'menu',
        'aria-expanded': anchor !== null,
        'aria-controls': anchor ? id : undefined,
        onClick: (event) => (anchor ? setAnchor(null) : open(event.currentTarget, event.detail === 0)),
        onKeyDown: (event) => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          open(event.currentTarget, true);
        },
      })}
      {anchor && (
        <Floating
          id={id}
          anchor={anchor}
          side={side}
          align={align}
          gap={6}
          takeFocus={(box) => (byKeyboard ? box.querySelector<HTMLElement>('button:not(:disabled)') : box)}
          role="menu"
          aria-label={label}
          className="z1-menu"
          onOutside={() => setAnchor(null)}
          onKeyDown={onKeyDown}
        >
          {entries.map((entry, i) => {
            if (!entry) return null;
            if (entry === 'line') return <hr key={i} />;
            if ('heading' in entry) return <p key={i}>{entry.heading}</p>;
            const { checked, icon, hint, keys, danger, disabled, onSelect } = entry;
            return (
              <button
                key={i}
                type="button"
                role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                aria-checked={checked}
                tabIndex={-1}
                disabled={disabled}
                data-danger={danger || undefined}
                onPointerMove={(event) => event.currentTarget.focus({ preventScroll: true })}
                onClick={() => {
                  close();
                  onSelect();
                }}
              >
                {checked !== undefined && <Icon name="check" className={checked ? undefined : 'invisible'} />}
                {icon && <Icon name={icon} />}
                <span className="z1-menu-text">
                  {entry.label}
                  {hint && <small>{hint}</small>}
                </span>
                {keys && <Kbd keys={keys} />}
              </button>
            );
          })}
        </Floating>
      )}
    </>
  );
}
