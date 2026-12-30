/** Prints what lies inside of `paper`, an element with the class `paper`. Needs `paper.css`. */
export async function printPaper(paper: HTMLElement): Promise<void> {
  // A picture that is still on its way would be missing on the paper.
  await Promise.all([...paper.querySelectorAll('img')].map((image) => image.decode().catch(() => {})));
  window.print();
}
