// How wide words are. The cards of a sentence are as wide as their words, so this has to be known before they are laid out.

let pen: CanvasRenderingContext2D | null = null;

/** Width of a word, measured in the height of its letters. */
export function widthInLetters(text: string): number {
  pen ??= document.createElement('canvas').getContext('2d')!;
  const root = getComputedStyle(document.documentElement);
  pen.font = `${root.getPropertyValue('--font-weight-semibold') || 600} 100px ${root.getPropertyValue('--font-display') || 'sans-serif'}`;
  return pen.measureText(text).width / 100;
}
