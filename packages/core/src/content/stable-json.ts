import { toBytes, type Bytes } from '../util/hash.ts';

/**
 * JSON with sorted keys and without undefined fields. Equal content always gives
 * the same text, so it also gives the same hash and is never downloaded twice.
 */
export function stableStringify(value: unknown): string {
  return write(value) ?? 'null';
}

/** The bytes that are published, hashed and signed. */
export function stableBytes(value: unknown): Bytes {
  return toBytes(new TextEncoder().encode(stableStringify(value)));
}

/** Returns undefined for values JSON cannot express, which leaves their field out. */
function write(value: unknown): string | undefined {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) as string | undefined;
  if (Array.isArray(value)) return `[${value.map((item) => write(item) ?? 'null').join(',')}]`;
  if ('toJSON' in value && typeof value.toJSON === 'function') return write(value.toJSON());
  const fields: string[] = [];
  for (const [key, field] of Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const text = write(field);
    if (text !== undefined) fields.push(`${JSON.stringify(key)}:${text}`);
  }
  return `{${fields.join(',')}}`;
}
