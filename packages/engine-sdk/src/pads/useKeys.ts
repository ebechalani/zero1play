import { useEffect, useEffectEvent } from 'react';
import type { Lang } from '@zero1/core';
import { echo } from './echo.ts';
import { signOf, type SignKind } from './signs.ts';

export interface KeysOptions {
  lang: Lang;
  /** Hears nothing while this is true. A good value is `env.paused || env.reveal || isSolved`. */
  paused?: boolean;
  /** What the game listens to. `digits` are 0 to 9, a comma and a minus. Default: `all`, with space and marks. */
  signs?: SignKind;
  /**
   * A sign was typed: a letter as it was written, a digit always as 0 to 9. لا is one key and two letters.
   * Return false when it does not fit: then its key on the screen shakes its head.
   */
  onSign(sign: string): void | false;
  onDelete?(): void;
  onEnter?(): void;
}

/** Fields that want the letters for themselves, and dialogs in front of the game. */
const isBusy = ({ target }: KeyboardEvent) =>
  (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]') !== null) ||
  document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]') !== null;

/** Whether the last thing that moved the focus was a key, and the button it moved to. */
let isWalking = false;
let walkedTo: Element | null = null;
let isWatching = false;
/** Follows the focus. `:focus-visible` cannot tell: it says yes as soon as somebody types a letter after a click. */
function watchFocus() {
  if (isWatching) return;
  isWatching = true;
  walkedTo = document.activeElement?.matches(':focus-visible') ? document.activeElement : null;
  addEventListener('keydown', ({ key }) => {
    if (key === 'Tab' || key.startsWith('Arrow')) isWalking = true;
  }, true);
  addEventListener('pointerdown', ({ target }) => {
    isWalking = false;
    // Whoever clicks the button that has the focus already is writing with the mouse beside the keyboard.
    if (target instanceof Element && walkedTo?.contains(target)) walkedTo = null;
  }, true);
  addEventListener('focusin', ({ target }) => (walkedTo = isWalking && target instanceof Element ? target : null), true);
}

/**
 * Somebody walked to a button with the keys and wants to press it. A button that was only clicked keeps
 * the focus as well, but then a child who goes on writing means a space.
 */
const isAtButton = ({ target }: KeyboardEvent) =>
  target instanceof Element && target === walkedTo && target.closest('button, a[href], summary, [role="button"], [role="slider"]') !== null;

/**
 * Listens to the real keyboard, before the app does: what the game uses does not reach the shortcuts of a
 * presentation. Tab, Escape, the arrows and everything with Ctrl, Alt or Meta keep their meaning.
 */
export function useKeys({ lang, paused = false, signs = 'all', onSign, onDelete, onEnter }: KeysOptions): void {
  /** True when the game used the key. */
  const take = useEffectEvent((event: KeyboardEvent): boolean => {
    if (event.key === 'Backspace' || event.key === 'Delete') {
      if (!onDelete) return false;
      onDelete();
      echo('delete', true);
      return true;
    }
    if (event.key === 'Enter') {
      if (!onEnter || isAtButton(event)) return false;
      if (!event.repeat) {
        onEnter();
        echo('enter', true);
      }
      return true;
    }
    const sign = signOf(event, lang, signs);
    if (sign === null || (sign === ' ' && isAtButton(event))) return false;
    // Small children keep a key down for long. They mean one letter.
    if (!event.repeat) echo(sign === ' ' ? 'space' : sign, onSign(sign) !== false);
    return true;
  });

  useEffect(watchFocus, []);
  useEffect(() => {
    if (paused) return;
    /** A space that was used must not press the button that has the focus when it comes up again. */
    let isSpaceUsed = false;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || isBusy(event)) return;
      const isUsed = take(event);
      if (event.key === ' ') isSpaceUsed = isUsed;
      if (isUsed) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== ' ' || !isSpaceUsed) return;
      isSpaceUsed = false;
      event.preventDefault();
    };
    addEventListener('keydown', onKeyDown, true);
    addEventListener('keyup', onKeyUp, true);
    return () => {
      removeEventListener('keydown', onKeyDown, true);
      removeEventListener('keyup', onKeyUp, true);
    };
  }, [paused]);
}
