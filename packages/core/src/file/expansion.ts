/** A part of a document that others can refer to: how many items it has, and its slice of the list of references. */
export interface Part {
  size: number;
  from: number;
  to: number;
}

const MAX_CHAIN = 200;

/**
 * Would following every reference stay within `limit` items? A reference counts
 * as well, because looking it up takes time even when it leads nowhere.
 *
 * A few lines that use each other ten times over stand for billions of shapes,
 * and freeze whoever tries to draw them. Parts that contain each other in a
 * circle have no size at all and are refused.
 */
export function staysWithin(limit: number, start: Part, parts: ReadonlyMap<string, Part>, references: readonly string[]): boolean {
  const sizes = new Map<Part, number>();
  const sizeOf = (part: Part, chain: number): number => {
    const known = sizes.get(part);
    if (known !== undefined) return known;
    if (chain > MAX_CHAIN) return Infinity;
    // Stays infinite while we are inside, so coming back here means a circle.
    sizes.set(part, Infinity);
    let size = part.size;
    for (let i = part.from; i < part.to && size <= limit; i++) {
      const target = parts.get(references[i]);
      size += 1 + (target && target !== part ? sizeOf(target, chain + 1) : 0);
    }
    sizes.set(part, size);
    return size;
  };
  return sizeOf(start, 0) <= limit;
}
