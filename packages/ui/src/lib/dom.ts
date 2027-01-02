const CONTROLS = 'a[href], button, input, select, textarea, summary, [tabindex]';

/** The controls inside `root` that Tab can reach, in order. */
export function tabStops(root: Element): HTMLElement[] {
  const chosenRadios = new Set<string>();
  for (const radio of root.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')) chosenRadios.add(radio.name);
  return [...root.querySelectorAll<HTMLElement>(CONTROLS)].filter((el) => {
    if (el.tabIndex < 0 || el.matches(':disabled') || el.closest('[inert], [hidden]')) return false;
    // Tab only visits the chosen option of a radio group.
    if (el instanceof HTMLInputElement && el.type === 'radio') return el.checked || !chosenRadios.has(el.name);
    return true;
  });
}

/** Where the focus goes when a box opens: to the control marked `data-autofocus`, or else to the first one. */
export function firstStop(root: Element): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-autofocus]') ?? tabStops(root)[0] ?? root.querySelector<HTMLElement>('[tabindex]');
}

/**
 * Opens a window in which nothing has the focus yet. The browser would give it to the first control, scroll down to it,
 * and in Safari also show the ring of the keyboard there after a tap.
 */
export function openQuietly(dialog: HTMLDialogElement): void {
  const box = dialog.firstElementChild;
  box?.toggleAttribute('inert', true);
  dialog.showModal();
  box?.toggleAttribute('inert', false);
}

/** Keeps Tab inside `root`: after the last control comes the first one again. */
export function loopFocus(event: { key: string; shiftKey: boolean; preventDefault(): void }, root: HTMLElement): void {
  if (event.key !== 'Tab') return;
  const stops = tabStops(root);
  const first = stops[0];
  const last = stops.at(-1);
  const active = document.activeElement;
  if (!first || !last) {
    event.preventDefault();
  } else if (event.shiftKey && (active === first || !root.contains(active) || active?.contains(first))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !root.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

/** A key pressed in the open list of a select field. The browser closes the list by itself. */
export function inSelectList(event: { target: EventTarget }): boolean {
  return event.target instanceof HTMLOptionElement;
}

/** Reading direction at an element. An Arabic activity can sit inside an English page. */
export function isRtl(el: Element | null): boolean {
  return el?.closest('[dir]')?.getAttribute('dir') === 'rtl';
}

/** Resolves when the animations of an element are over. Right away when it has none. */
export async function settled(el: Element | null): Promise<void> {
  await Promise.allSettled((el?.getAnimations?.() ?? []).map((animation) => animation.finished));
}
