// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIconSvg, logoSvg } from './logo.ts';
import { Mascot } from './Mascot.tsx';
import { PILLAR, type Who } from './parts.ts';
import { figure, POSES } from './poses.ts';
import { mascotSvg } from './static.ts';

const WHO: Who[] = ['zero', 'one'];
const EXPRESSIONS = Object.keys(POSES.zero) as (keyof typeof POSES.zero)[];
const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((match) => match[1]);

function expectSound(svg: string) {
  expect(svg).not.toMatch(/<text|<script|<image|<foreignObject|<filter|href|NaN|undefined|Infinity/);
  const ids = all(svg, / id="([^"]+)"/g);
  expect(new Set(ids).size).toBe(ids.length);
  expect(all(svg, /url\(#([^)]+)\)/g).filter((id) => !ids.includes(id))).toEqual([]);
}

describe('still pictures', () => {
  it.each(WHO.flatMap((who) => EXPRESSIONS.map((expression) => [who, expression] as const)))('draws %s %s', (who, expression) => {
    const svg = mascotSvg(who, expression);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 512 640"/);
    expect(svg.length).toBeLessThan(24_000);
    expectSound(svg);
    expectSound(mascotSvg(who, expression, { flip: true, talking: true, look: [1, -1] }));
  });

  it('gives every expression a picture of its own', () => {
    // Ids carry the name of the expression, so they do not count as a difference.
    const pictures = WHO.flatMap((who) => EXPRESSIONS.map((expression) => mascotSvg(who, expression).replaceAll(`${who}-${expression}-`, '')));
    expect(new Set(pictures).size).toBe(20);
  });

  it('turns the pose around, but never the digit', () => {
    const [normal, turned] = [false, true].map((flip) => mascotSvg('one', 'explaining', { flip }).replace(/one-explaining(-flip)?-/g, ''));
    const flag = 'M102 108C105 12 74 -50';
    expect(normal).toContain(flag);
    expect(turned).toContain(flag);
    expect(normal).toContain('translate(164 -252)');
    expect(turned).toContain('translate(-164 -252)');
  });

  it('puts nothing in front of the quiff of ONE', () => {
    const lowestHair = PILLAR.top + 100;
    for (const flip of [false, true]) {
      for (const expression of EXPRESSIONS) {
        const { at, parts } = figure('one', expression, { flip }).parts!.find((part) => part.name === 'extra-front')!;
        if (parts!.length) expect(at.x > PILLAR.half || at.y > lowestHair, `${expression}, flip ${flip}`).toBe(true);
      }
    }
  });
});

describe('logo', () => {
  it('is made of paths only', () => {
    for (const svg of [logoSvg(), logoSvg({ sticker: true }), appIconSvg(), appIconSvg({ rounded: true })]) expectSound(svg);
    expect(appIconSvg()).toContain('viewBox="0 0 1024 1024"');
  });
});

describe('Mascot', () => {
  let root: Root;
  let host: HTMLElement;
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.useFakeTimers();
    host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('never shares an id with another mascot on the page', () => {
    act(() => root.render([<Mascot key={1} who="zero" />, <Mascot key={2} who="zero" />, <Mascot key={3} who="one" expression="celebrating" />]));
    expectSound(host.innerHTML);
  });

  it('melts from one expression into the next', () => {
    act(() => root.render(<Mascot who="one" expression="idle" />));
    const svg = host.querySelector('svg')!;
    expect(svg.dataset.expression).toBe('idle');
    act(() => root.render(<Mascot who="one" expression="hint" />));
    expect(host.querySelector('svg')).toBe(svg);
    expect(svg.dataset.expression).toBe('hint');
    expect(svg.querySelectorAll('.z1m-out').length).toBeGreaterThan(0);
    act(() => void vi.advanceTimersByTime(400));
    expect(svg.querySelectorAll('.z1m-out')).toHaveLength(0);
    expect(svg.querySelector('.z1m-bulb-2')).not.toBeNull();
  });

  it('is decoration until it has a title', () => {
    act(() => root.render(<Mascot who="zero" />));
    expect(host.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    act(() => root.render(<Mascot who="zero" title="Zero" />));
    expect(host.querySelector('svg')!.getAttribute('aria-hidden')).toBeNull();
    expect(host.querySelector('svg')!.getAttribute('aria-label')).toBe('Zero');
  });
});
