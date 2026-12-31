import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { drawing } from './drawings.ts';
import { Icon, ICON_NAMES } from './Icon.tsx';

/** The points an outline passes through. The handles of its curves may lie outside the picture. */
const points = (path: string) => [...path.matchAll(/[MLC][^MLCZ]*/g)].map(([step]) => step.slice(1).split(' ').map(Number).slice(-2));

describe('icons', () => {
  it.each(ICON_NAMES)('draws %s inside the 48 grid', (name) => {
    const { main, soft = '' } = drawing(name);
    const all = points(main + soft).flat();
    expect(all.length).toBeGreaterThan(6);
    expect(all.every((value) => value >= 1.5 && value <= 46.5)).toBe(true);
  });

  it('gives every icon a picture of its own', () => {
    // The levels are the same three Ones: how many of them are in the first tone makes the difference.
    expect(new Set(ICON_NAMES.map((name) => `${drawing(name).main}|${drawing(name).soft}`)).size).toBe(ICON_NAMES.length);
  });

  it('is hidden from screen readers until it has a title', () => {
    const silent = renderToStaticMarkup(createElement(Icon, { name: 'trash' }));
    expect(silent).toContain('aria-hidden="true"');
    const spoken = renderToStaticMarkup(createElement(Icon, { name: 'trash', title: 'Delete' }));
    expect(spoken).toContain('role="img"');
    expect(spoken).toContain('<title>Delete</title>');
    expect(spoken).not.toContain('aria-hidden');
  });

  it('turns only directional icons around in Arabic', () => {
    const turns = (name: (typeof ICON_NAMES)[number]) => renderToStaticMarkup(createElement(Icon, { name })).includes('--dir');
    expect((['back', 'forward', 'next', 'undo', 'list', 'logout'] as const).every(turns)).toBe(true);
    expect((['play', 'skip', 'turn-left', 'turn-right', 'arrow-left', 'history'] as const).some(turns)).toBe(false);
  });
});
