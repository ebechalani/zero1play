import { describe, expect, it } from 'vitest';
import { paintProps } from './paint.ts';

const labelOn = (paint: `#${string}`) => (paintProps(paint).style as Record<string, string>)['--label'];

describe('paintProps', () => {
  it('leaves the colours of the toy box to the style sheet', () => {
    expect(paintProps('leaf')).toEqual({ 'data-paint': 'leaf' });
  });
  it('writes in white on dark colours and in ink on light ones', () => {
    for (const dark of ['#1e3a8a', '#8b5cf6', '#2563eb', '#1f6f4a', '#000'] as const) expect(labelOn(dark)).toBe('var(--color-white)');
    for (const light of ['#fbbf24', '#ff6b6b', '#5cc45a', '#e9e4d4', '#fff'] as const) expect(labelOn(light)).toBe('var(--color-ink)');
  });
  it('darkens a colour along its own hue', () => {
    const style = paintProps('#fbbf24').style as Record<string, string>;
    expect(style['--deep']).toBe('hsl(43 96% 44%)');
    expect((paintProps('#808080').style as Record<string, string>)['--deep']).toBe('hsl(0 0% 39%)');
  });
});
