import { isRtl } from './dom.ts';

/** Makes the keyboard work the same in every browser. Called once, when an app starts. */
export function setUpKeyboard(): void {
  ringForKeysOnly();
  arrowsAsTheyPoint();
}

/** Fields to write in. They always show that they have the focus, as the browser wants it. */
const WRITTEN = 'textarea, input:not([type="radio"], [type="checkbox"], [type="range"], [type="color"], [type="file"], [type="button"])';

/**
 * Shows the ring of the keyboard only to those who use the keyboard. In Safari, a button does not take the focus from a
 * finger or the mouse. After a tap, everything that the app itself gives the focus to would therefore get the ring: the
 * first button of every window, and the way on at the end of every game. So each `focus()` says what was used last.
 * The ring comes as soon as somebody goes on with the keys there.
 */
function ringForKeysOnly(): void {
  let byKeys = false;
  /** Has got the focus after a tap, and shows no ring. */
  let quiet: HTMLElement | SVGElement | null = null;
  addEventListener('pointerdown', () => void (byKeys = false), true);
  for (const { prototype } of [HTMLElement, SVGElement]) {
    const { focus } = prototype;
    prototype.focus = function (this: HTMLElement | SVGElement, options?: FocusOptions) {
      const isWritten = this.matches(WRITTEN);
      focus.call(this as never, isWritten ? options : { focusVisible: byKeys, ...options });
      quiet = isWritten || byKeys ? null : this;
    };
  }
  addEventListener(
    'keydown',
    ({ altKey, ctrlKey, metaKey }) => {
      // Shortcuts are for everybody. Browsers show no ring for them either.
      if (altKey || ctrlKey || metaKey) return;
      byKeys = true;
      const at = quiet;
      quiet = null;
      if (!at || at !== document.activeElement || at.matches(':focus-visible')) return;
      // Chrome thinks about the ring again only when the focus comes anew. Nobody needs to hear that it was gone for a moment.
      const moment = new AbortController();
      for (const type of ['blur', 'focusout']) addEventListener(type, (event) => event.stopImmediatePropagation(), { capture: true, signal: moment.signal });
      at.blur();
      moment.abort();
      at.focus({ preventScroll: true });
    },
    true,
  );
}

/**
 * In Arabic, the left arrow key makes the value of a slider larger and goes on to the next choice, because both lie on
 * the left. In Safari it goes the other way, as in English.
 */
function arrowsAsTheyPoint(): void {
  addEventListener('keydown', (event) => {
    const { key, target } = event;
    const isOn = key === 'ArrowLeft';
    if (!(isOn || key === 'ArrowRight') || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!(target instanceof HTMLInputElement) || !isRtl(target)) return;
    if (target.type === 'range') {
      event.preventDefault();
      const before = target.value;
      if (isOn) target.stepUp();
      else target.stepDown();
      if (target.value !== before) for (const type of ['input', 'change']) target.dispatchEvent(new Event(type, { bubbles: true }));
    } else if (target.type === 'radio') {
      event.preventDefault();
      const all = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]:not(:disabled)')].filter(({ name, form }) => name === target.name && form === target.form);
      const next = all[(all.indexOf(target) + (isOn ? 1 : -1) + all.length) % all.length];
      next.focus();
      next.click();
    }
  });
}
