import { useEffect, useLayoutEffect, type KeyboardEvent, type RefObject } from 'react';
import { useLocale } from '@zero1/i18n';
import { useView, view } from './view.ts';

const controlIn = (place: Element | null | undefined, name = 'title') => place?.querySelector<HTMLElement>(`[data-control="${name}"]`);

/** From row to row with the arrow keys. To the sides they open and close, or lead below and back, as in every tree. */
export function walk(event: KeyboardEvent<HTMLElement>) {
  const control = (event.target as Element).closest<HTMLElement>('[data-control]');
  const row = control?.closest('.entry');
  if (!control || !row || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const rows = [...event.currentTarget.querySelectorAll('.entry')];
  const { control: name } = control.dataset;
  const go = (to: Element | null | undefined) => (controlIn(to, name) ?? controlIn(to))?.focus();

  const isForward = event.key === (getComputedStyle(control).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step) go(rows[rows.indexOf(row) + step]);
  else if (name !== 'title' || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  else if (control.ariaExpanded === `${!isForward}`) control.click();
  else if (isForward && control.ariaExpanded) go(rows[rows.indexOf(row) + 1]);
  else if (!isForward) go(row.closest('.branch-below')?.parentElement?.querySelector(':scope > .entry'));
  event.preventDefault();
}

/** A form that has just opened is all in view, and somebody can write in their own language at once. */
export function useInView(form: RefObject<HTMLFormElement | null>) {
  const { lang } = useLocale();
  useLayoutEffect(() => {
    form.current!.querySelector<HTMLElement>(`input[lang="${lang}"]`)!.focus({ preventScroll: true });
    form.current!.scrollIntoView({ block: 'nearest' });
  }, []);
}

/** A question that closes holds on to the focus for a moment. */
const CLOSING = 300;

/** Whoever has finished with an entry goes on at the same place, as soon as the tree shows it there. */
export function useWanted(isReady: boolean) {
  const wanted = useView((state) => state.wanted);
  useEffect(() => {
    if (!wanted || !isReady) return;
    const timer = setTimeout(
      () => {
        const place = document.querySelector(wanted.id === null ? '.page-actions' : `[data-entry="${CSS.escape(wanted.id)}"]`);
        for (const name of [wanted.name, 'more']) {
          const control = controlIn(place, name);
          control?.focus();
          // On a phone some of them are only in the menu.
          if (control && document.activeElement === control) break;
        }
        view.setState({ wanted: null });
      },
      document.querySelector('dialog[data-closing]') ? CLOSING : 0,
    );
    return () => clearTimeout(timer);
  }, [wanted, isReady]);
}
