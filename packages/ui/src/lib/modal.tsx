import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent, SyntheticEvent } from 'react';
import { firstStop, inSelectList, loopFocus, openQuietly, settled } from './dom.ts';

/* The open dialogs, front one last. Everything outside the front one is inert, so
   toasts have to know where to live. */
let stack: readonly HTMLDialogElement[] = [];
const watchers = new Set<() => void>();
/** Where each dialog gives the focus back to. */
const openers = new WeakMap<Element, Element | null>();

function setStack(next: readonly HTMLDialogElement[]): void {
  if ((stack.length === 0) !== (next.length === 0)) holdPage(next.length > 0);
  stack = next;
  watchers.forEach((tell) => tell());
}

/** Stops the page behind a dialog from scrolling, and keeps the room of its scrollbar so nothing jumps. */
function holdPage(hold: boolean): void {
  const page = document.documentElement;
  const scrolls = page.scrollHeight > page.clientHeight;
  page.style.overflow = hold ? 'hidden' : '';
  page.style.scrollbarGutter = hold && scrolls ? 'stable' : '';
}

function watch(tell: () => void): () => void {
  watchers.add(tell);
  return () => watchers.delete(tell);
}

/** What has the focus now. When one dialog follows another, the first is still fading and passes on its own opener. */
function currentOpener(): Element | null {
  const fading = document.querySelector('dialog[data-closing]');
  return (fading && openers.get(fading)) ?? document.activeElement;
}

/** The dialog in front, or null. */
export function useFrontModal(): HTMLDialogElement | null {
  return useSyncExternalStore(watch, () => stack.at(-1) ?? null, () => null);
}

export interface ModalOptions {
  open: boolean;
  onClose(): void;
  /** False when Escape and a click outside must not close it. */
  dismissible?: boolean;
}

/**
 * Drives a native `<dialog>` from React state: focus moves in, stays in and goes
 * back to where it was, and the closing animation finishes before it disappears.
 * An element marked `data-autofocus` receives the focus, otherwise the first control.
 */
export function useModal({ open, onClose, dismissible = true }: ModalOptions) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // On the page: until the closing animation is over.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!mounted || !dialog) return;
    const opener = currentOpener();
    openers.set(dialog, opener);
    // The next effect finds the right control for the focus.
    openQuietly(dialog);
    return () => {
      dialog.close();
      const front = stack.filter((other) => other !== dialog).at(-1);
      if (!(opener instanceof HTMLElement) || !opener.isConnected || (front && !front.contains(opener))) return;
      // The browser has given the focus back already, in Safari with the ring for keys.
      if (document.activeElement === opener) opener.blur();
      opener.focus({ preventScroll: true });
    };
  }, [mounted]);

  // In front: only while it is really open.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!mounted || !open || !dialog) return;
    setStack([...stack, dialog]);
    firstStop(dialog)?.focus({ preventScroll: true });
    return () => setStack(stack.filter((other) => other !== dialog));
  }, [mounted, open]);

  useEffect(() => {
    if (open || !mounted) return;
    let waiting = true;
    void settled(ref.current).then(() => {
      if (waiting) setMounted(false);
    });
    return () => {
      waiting = false;
    };
  }, [open, mounted]);

  const dismiss = () => {
    if (open && dismissible) onClose();
  };

  return {
    mounted,
    dialogProps: {
      ref,
      'data-closing': open ? undefined : '',
      onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
        if (event.defaultPrevented || inSelectList(event) || (event.key !== 'Escape' && event.key !== 'Tab')) return;
        event.stopPropagation();
        if (event.key === 'Tab') return loopFocus(event, event.currentTarget);
        event.preventDefault();
        dismiss();
      },
      // The back gesture of Android. A file chooser inside the dialog also sends `cancel`, hence the check.
      onCancel(event: SyntheticEvent<HTMLDialogElement>) {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        dismiss();
      },
      // Closed by the browser itself, for example by `<form method="dialog">`.
      onClose(event: SyntheticEvent<HTMLDialogElement>) {
        if (event.target === event.currentTarget && !event.currentTarget.open && open) onClose();
      },
      onPointerDown(event: PointerEvent<HTMLDialogElement>) {
        pressedOutside.current = event.target === event.currentTarget;
      },
      // Selecting text and letting go outside is not a click outside.
      onClick(event: MouseEvent<HTMLDialogElement>) {
        if (pressedOutside.current && event.target === event.currentTarget) dismiss();
      },
    },
  };
}

/** Holds on to its last content while a dialog closes, although the caller may have cleared the data already. */
export const Freeze = memo(
  function Freeze({ children }: { open: boolean; children: ReactNode }) {
    return children;
  },
  (_, next) => !next.open,
);
