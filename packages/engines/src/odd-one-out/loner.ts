/**
 * Which one stands out: it is the only one without a partner, and all the others have one. `null` when
 * nobody stands out: everything is the same, or several are alone.
 */
export function loner(values: readonly (string | number | boolean)[]): number | null {
  const counts = new Map<string | number | boolean, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const alone = [...counts].filter(([, count]) => count === 1);
  return alone.length === 1 && counts.size > 1 ? values.indexOf(alone[0][0]) : null;
}
