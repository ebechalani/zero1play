import { describe, expect, it } from 'vitest';
import { stableBytes, stableStringify } from './stable-json.ts';

describe('stable JSON', () => {
  it('writes equal content the same way, whatever the order of its fields', () => {
    const a = { id: 'cow', name: { fr: 'vache', en: 'cow' }, list: [{ b: 1, a: 2 }] };
    const b = { list: [{ a: 2, b: 1 }], name: { en: 'cow', fr: 'vache' }, id: 'cow' };
    expect(stableStringify(a)).toBe('{"id":"cow","list":[{"a":2,"b":1}],"name":{"en":"cow","fr":"vache"}}');
    expect(stableBytes(a)).toEqual(stableBytes(b));
  });

  it('keeps the order of lists, because it means something', () => {
    expect(stableStringify([3, 1, 2])).toBe('[3,1,2]');
  });

  it('leaves out what is undefined, so an absent field and an undefined one are equal', () => {
    expect(stableStringify({ a: undefined, b: { c: undefined } })).toBe('{"b":{}}');
    expect(stableStringify([undefined, () => 1])).toBe('[null,null]');
    expect(stableStringify(undefined)).toBe('null');
  });

  it('writes everything else like JSON.stringify', () => {
    const value = ['قِطَّةٌ', 'é "quoted" \n \u2028 \ud800', -0, 1e21, 0.1, true, null, NaN, new Date(0), {}, []];
    expect(stableStringify(value)).toBe(JSON.stringify(value));
  });

  it('can be read back', () => {
    const value = { z: [1, { y: 'x' }], a: { '10': 1, '9': 2, __proto__x: 'ok' }, 'é': 'ü', E: null };
    expect(JSON.parse(stableStringify(value))).toEqual(value);
    expect(new TextDecoder().decode(stableBytes(value))).toBe(stableStringify(value));
  });
});
