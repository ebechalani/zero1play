import { picturesIn } from '@zero1/art';

/**
 * Safari and the app for Linux always print between the margins of the printer. Chrome, Edge and Firefox
 * take those that a style sheet asks for. Each of the two families names itself by a number that never changes.
 */
export const usesPrinterMargins = (userAgent: string) => userAgent.includes('AppleWebKit/605');

// Style sheets ask for it, also when somebody prints with the keyboard.
if (usesPrinterMargins(navigator.userAgent)) document.documentElement.dataset.margins = 'printer';

/** Prints what lies inside of `paper`, an element with the class `paper`. Needs `paper.css`. */
export async function printPaper(paper: HTMLElement): Promise<void> {
  await picturesIn(paper);
  window.print();
}
