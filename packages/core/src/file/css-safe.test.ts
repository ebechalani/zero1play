import { describe, expect, it } from 'vitest';
import { cleanDeclarations, cleanStylesheet, isSafeCss } from './css-safe.ts';

/** The cleaned text, and what was reported. */
function clean(cleaner: typeof cleanDeclarations, css: string): [string, string[]] {
  const removed: string[] = [];
  return [cleaner(css, (what) => removed.push(what)), removed];
}

describe('isSafeCss', () => {
  it.each([
    '#ff0000', 'rgb(1 2 3 / 50%)', 'color-mix(in srgb, red 20%, white)', 'M10 10L20 20Z', 'translate(5,5) rotate(45 10 10)',
    'url(#a)', 'url("#a b")', "url( '#a' )", 'URL(#a)', "'Comic Sans MS', sans-serif", 'drop-shadow(0 0 2px rgb(0 0 0 / .2))', '',
  ])('accepts %s', (value) => expect(isSafeCss(value)).toBe(true));
  it.each([
    'url(https://example.com/a.png)', 'url("//example.com/a.svg#b")', 'url(a.svg#b)', 'url()', 'url(#a', 'url(data:image/png;base64,AAAA)', 'url(#a)url(b)',
    'image-set("https://example.com/a.png" 1x)', 'src("https://example.com")', 'expression(alert(1))', '\\75rl(https://example.com)', 'rgb(url(https://example.com))',
    '/* url(https://example.com) */ red',
  ])('refuses %s', (value) => expect(isSafeCss(value)).toBe(false));
  it('is not slowed down by a million letters', () => {
    expect(isSafeCss(`${'a'.repeat(1_000_000)} rgb(1 2 3)`)).toBe(true);
    expect(isSafeCss(`url(${' '.repeat(1_000_000)}`)).toBe(false);
  });
});

describe('cleanDeclarations', () => {
  it('leaves harmless styles exactly as they are', () => {
    const style = "fill:#e30613;stroke:none;-inkscape-font-specification:'sans-serif, Bold' ;; mix-blend-mode:multiply;";
    expect(clean(cleanDeclarations, style)).toEqual([style, []]);
  });
  it('takes out only what loads something', () => {
    const style = "fill:red;background:url('https://example.com/;a.png');opacity:.5;";
    expect(clean(cleanDeclarations, style)).toEqual(['fill:red;opacity:.5', ["background:url('https://example.com/;a.png')"]]);
  });
  it('drops blocks, which have no place there', () => {
    expect(clean(cleanDeclarations, 'fill:red;a{b:url(x)}')).toEqual(['fill:red', ['a']]);
  });
});

describe('cleanStylesheet', () => {
  it.each([
    '\n\t.st0{fill:#E30613;}\n\t.st1{clip-path:url(#SVGID_2_);}\n',
    '@charset "utf-8";@media (prefers-color-scheme: dark){path:not(.a){fill:white}}',
    '@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}} .a:nth-child(2n+1){animation:spin 2s linear infinite}',
    '/* made by hand */ .a > .b, #c { fill: rgb(1,2,3) }',
  ])('leaves harmless styles exactly as they are: %s', (css) => expect(clean(cleanStylesheet, css)).toEqual([css, []]));
  it.each<[string, string, string[]]>([
    ['@import "https://example.com/a.css";.a{fill:red}', '.a{fill:red}', ['@import']],
    ["@import url('https://example.com/a.css') screen;.a{fill:red}", '.a{fill:red}', ['@import']],
    ['@font-face{font-family:A;src:url(https://example.com/a.woff)}.a{fill:red}', '.a{fill:red}', ['@font-face']],
    ['.a{fill:red;background:url(https://example.com/a.png)}.b{fill:blue}', '.a{fill:red}.b{fill:blue}', ['background:url(https://example.com/a.png)']],
    ['@media print{.a{background:url(//example.com);fill:red}}', '@media print{.a{fill:red}}', ['background:url(//example.com)']],
    ['/* } */.a{fill:red;b:url(x)}', ' .a{fill:red}', ['b:url(x)']],
    ['.a[href="url(x)"]{fill:red}.b{fill:blue}', '.b{fill:blue}', ['.a[href="url(x)"]']],
  ])('cleans %s', (css, cleaned, removed) => {
    expect(clean(cleanStylesheet, css)).toEqual([cleaned, removed]);
  });
  it('gives up on styles that only make sense to an attacker', () => {
    const nested = `${'@media print{'.repeat(50)}a{b:url(x)}${'}'.repeat(50)}`;
    expect(clean(cleanStylesheet, nested)[0]).not.toContain('url(');
    expect(clean(cleanStylesheet, '"}</style>" .a{b:url(x)')[0]).toBe('');
    expect(clean(cleanStylesheet, `.a{b:url(x)}${'{'.repeat(100_000)}`)[0]).toBe('.a{}');
  });
});
