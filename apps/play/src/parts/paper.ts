import { picturesIn } from '@zero1/art';

/** Prints what lies inside of `paper`, an element with the class `paper`. Needs `paper.css`. */
export async function printPaper(paper: HTMLElement): Promise<void> {
  await picturesIn(paper);
  window.print();
}
