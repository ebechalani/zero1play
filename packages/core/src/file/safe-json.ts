import { Zero1FileError } from './errors.ts';

/** Setting these on an object can change every other object in the app. */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** Real content stays below 20. Code that walks data by calling itself runs out of stack far later. */
const MAX_DEPTH = 100;

/** Reads JSON from a foreign file. Refuses what is only ever written to attack. */
export function parseForeignJson(bytes: Uint8Array): unknown {
  let root: unknown;
  try {
    root = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch (error) {
    throw new Zero1FileError('damaged', `Not readable as JSON: ${String(error).slice(0, 200)}`);
  }
  const open: { value: unknown; depth: number }[] = [{ value: root, depth: 0 }];
  for (let next = open.pop(); next; next = open.pop()) {
    const { value, depth } = next;
    if (typeof value !== 'object' || value === null) continue;
    if (depth > MAX_DEPTH) throw new Zero1FileError('unsafe', 'JSON is nested too deeply');
    if (!Array.isArray(value)) {
      const key = Object.keys(value).find((name) => FORBIDDEN_KEYS.has(name));
      if (key) throw new Zero1FileError('unsafe', `JSON contains the key ${key}`);
    }
    for (const child of Object.values(value)) if (typeof child === 'object') open.push({ value: child, depth: depth + 1 });
  }
  return root;
}
