/**
 * A private copy of plain data: text, finite numbers, true, false, null, lists and
 * simple objects. Fields that are `undefined` are left out.
 *
 * IndexedDB could also keep a Map, a Date or a typed array, but SQLite keeps JSON
 * and would quietly turn them into something else. Every storage refuses them, so
 * the mistake shows up in the first test and not as lost work on some devices.
 */
export function plainCopy<T>(value: T): T {
  return value === undefined ? value : (copy(value, 'value') as T);
}

function copy(value: unknown, name: string): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return value;
  if (Array.isArray(value)) {
    const items: unknown[] = [];
    for (const item of value) items.push(copy(item, name));
    return items;
  }
  if (typeof value === 'object' && isSimple(value)) {
    const fields: [string, unknown][] = [];
    for (const [key, field] of Object.entries(value)) if (field !== undefined) fields.push([key, copy(field, key)]);
    // Unlike an assignment, this also keeps a field called `__proto__` an ordinary field.
    return Object.fromEntries(fields);
  }
  throw new TypeError(`"${name}" cannot be stored, because ${describe(value)} is not plain data`);
}

/** True for `{ ... }`, also when it comes from another window, and false for instances of a class. */
function isSimple(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || Object.getPrototypeOf(prototype) === null;
}

function describe(value: unknown): string {
  if (typeof value === 'number') return String(value);
  return typeof value === 'object' ? (value?.constructor?.name ?? 'object') : typeof value;
}
