// Which key of a computer plays what. The place of a key counts and not its letter, so it is the
// same on English, French and Arabic keyboards.
const WHITE_ROW = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'];
const WHITE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
/** Above them, in the same order as on a piano. */
const BLACK_ROW: Record<string, number> = { KeyW: 1, KeyE: 3, KeyT: 6, KeyY: 8, KeyU: 10, KeyO: 13, KeyP: 15, BracketRight: 18 };

export type KeyMap = (key: Pick<KeyboardEvent, 'code' | 'shiftKey'>) => number | undefined;

/** A S D F … are the white keys from `first` on, W E T Y U the black ones. With Shift everything is an octave higher. */
export const pianoKeys =
  (first: number): KeyMap =>
  ({ code, shiftKey }) => {
    const above = WHITE[WHITE_ROW.indexOf(code)] ?? BLACK_ROW[code];
    return above === undefined ? undefined : first + above + (shiftKey ? 12 : 0);
  };

/** 1 2 3 … are the bars, from left to right. */
export const barKeys =
  (bars: readonly number[]): KeyMap =>
  ({ code }) => {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    return digit ? bars[Number(digit[1]) - 1] : undefined;
  };

/** The space bar and all the letters in the middle beat a drum. */
export const drumKeys: KeyMap = ({ code }) => (code === 'Space' || WHITE_ROW.includes(code) ? 0 : undefined);

/** Somebody writes, or another button has the focus and wants the space bar for itself. */
export function isTaken({ code, target }: Pick<KeyboardEvent, 'code' | 'target'>): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.matches('input, textarea, select')) return true;
  return code === 'Space' && target.matches('button, a, [role="button"]');
}
