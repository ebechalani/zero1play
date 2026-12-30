/**
 * Where something goes in the whole list, when it was moved in a list that shows only a part of it:
 * right behind the one it now follows, or in front of all the others that are shown.
 */
export function placeInWhole(whole: readonly string[], shown: readonly string[], from: number, to: number): { from: number; to: number } {
  const id = shown[from];
  const others = shown.filter((one) => one !== id);
  const rest = whole.filter((one) => one !== id);
  return { from: whole.indexOf(id), to: to === 0 ? rest.indexOf(others[0]) : rest.indexOf(others[to - 1]) + 1 };
}
