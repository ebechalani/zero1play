import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* Everything that is written has to be readable: 4.5 to 1. These numbers come from
   the style sheets themselves, so a colour that is tuned later is checked as well. */
const ENOUGH = 4.5;

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const colours: Record<string, string> = Object.fromEntries(
  Array.from(read('./styles.css').matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g), ([, name, hex]) => [name, hex]),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

describe('toys', () => {
  const paints = Array.from(read('./kids/kids.css').matchAll(/\.z1-paint(?:\[data-paint='(\w+)'\])? \{([^}]*)\}/g), ([, name = 'blue', body]) => ({ name, body }));

  /** What a paint does not set comes from the first one, blue. */
  function find(body: string, property: string): string {
    const [, token, hex] = `${body} ${paints[0].body}`.match(new RegExp(`--${property}: (?:var\\(--color-([\\w-]+)\\)|(#\\w{6}))`)) ?? [];
    return hex ?? colours[token];
  }

  it('come in ten paints', () => {
    expect(paints).toHaveLength(10);
  });
  it.each(paints)('$name: the label on the cap', ({ body }) => {
    expect(contrast(find(body, 'label'), find(body, 'base'))).toBeGreaterThanOrEqual(ENOUGH);
  });
});

describe('tools', () => {
  it.each([
    ['ink-3', 'white'],
    ['ink-3', 'paper'],
    ['ink-3', 'mist'],
    ['ink-2', 'line'],
    ['ink-2', 'blue-soft'],
    ['blue', 'white'],
    ['blue-deep', 'blue-soft'],
    ['white', 'blue'],
    ['white', 'danger'],
    ['danger', 'white'],
    ['white', 'ink'],
  ])('%s on %s', (text, ground) => {
    expect(contrast(colours[text], colours[ground])).toBeGreaterThanOrEqual(ENOUGH);
  });
  it.each(['turquoise', 'yellow', 'coral', 'purple', 'leaf', 'orange', 'pink'])('badges: the %s shade on its soft tone', (name) => {
    expect(contrast(colours[`${name}-shade`], colours[`${name}-soft`])).toBeGreaterThanOrEqual(ENOUGH);
  });
});
