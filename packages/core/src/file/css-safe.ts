/*
 * CSS inside foreign SVG files.
 *
 * What matters is that it cannot load anything. So nothing is searched for by
 * its bad name: every function, `@` rule and address must be a known harmless
 * one. Text that passes is kept exactly as it was.
 */

/** Functions that only compute. `url` is judged by its address. */
const FUNCTIONS = new Set(
  `rgb rgba hsl hsla hwb lab lch oklab oklch color color-mix
   matrix matrix3d translate translatex translatey translatez translate3d scale scalex scaley scalez scale3d
   rotate rotatex rotatey rotatez rotate3d skew skewx skewy perspective
   calc min max clamp var cubic-bezier steps linear
   circle ellipse inset polygon path rect
   blur brightness contrast drop-shadow grayscale hue-rotate invert opacity saturate sepia
   not is where nth-child nth-last-child nth-of-type nth-last-of-type lang`.split(/\s+/),
);
const AT_RULES = new Set(['media', 'supports', 'keyframes', '-webkit-keyframes', 'charset']);
const MAX_NESTING = 8;

/** Starting only where a name starts keeps this fast on a million letters without a bracket. */
const CALL = /(?<![-\w])([-\w]*)\(/g;
const INTERNAL_URL = /url\(\s*(?:#[^\s"'()]+|"#[^"()]*"|'#[^'()]*')\s*\)/iy;

/** Called with a short description of everything that is left out. */
export type Report = (what: string) => void;

/** True when a value cannot load anything. Strings and comments are judged too, so nothing can hide in them. */
export function isSafeCss(text: string): boolean {
  // Backslashes can spell any name in disguise, and drawing programs do not write them.
  if (text.includes('\\')) return false;
  if (!text.includes('(')) return true;
  for (const { 1: name, index } of text.matchAll(CALL)) {
    if (name.toLowerCase() === 'url') {
      INTERNAL_URL.lastIndex = index;
      if (!INTERNAL_URL.test(text)) return false;
    } else if (name && !FUNCTIONS.has(name.toLowerCase())) return false;
  }
  return true;
}

/** Cleans the content of a `style` attribute, or the declarations of one rule. */
export function cleanDeclarations(text: string, report: Report): string {
  if (isSafeCss(text)) return text;
  const kept: string[] = [];
  for (const { prelude, body } of statements(text)) {
    if (body === null && isSafeCss(prelude)) kept.push(prelude);
    else report(prelude.trim());
  }
  return kept.join(';');
}

/** Cleans the content of a `<style>` element. */
export function cleanStylesheet(css: string, report: Report, nesting = 0): string {
  if (isSafeStylesheet(css)) return css;
  if (nesting > MAX_NESTING) return '';
  let kept = '';
  for (const { prelude, body } of statements(withoutComments(css))) {
    const atRule = /^\s*(@[-\w]*)/.exec(prelude)?.[1];
    if (!isSafeStylesheet(prelude)) report(atRule ?? prelude.trim());
    else if (body === null) kept += `${prelude};`;
    else kept += `${prelude}{${atRule ? cleanStylesheet(body, report, nesting + 1) : cleanDeclarations(body, report)}}`;
  }
  return isSafeStylesheet(kept) ? kept : '';
}

function isSafeStylesheet(css: string): boolean {
  return isSafeCss(css) && [...css.matchAll(/@([-\w]*)/g)].every(([, name]) => AT_RULES.has(name.toLowerCase()));
}

function withoutComments(css: string): string {
  return css.replace(/"[^"]*"|'[^']*'|\/\*[^]*?(?:\*\/|$)/g, (match) => (match.startsWith('/*') ? ' ' : match));
}

interface Statement {
  prelude: string;
  /** What is between the braces, or null for `prelude;`. */
  body: string | null;
}

/** Cuts CSS into its outermost statements, without being fooled by strings and brackets. */
function statements(css: string): Statement[] {
  const found: Statement[] = [];
  let start = 0;
  let brace = 0;
  let braces = 0;
  let brackets = 0;
  const add = (statement: Statement, next: number) => {
    if (statement.prelude.trim()) found.push(statement);
    start = next;
    brackets = 0;
  };
  for (let at = 0; at < css.length; at++) {
    const c = css[at];
    if (c === '"' || c === "'") {
      const end = css.indexOf(c, at + 1);
      at = end === -1 ? css.length : end;
    } else if (c === '(') brackets++;
    else if (c === ')') brackets = Math.max(0, brackets - 1);
    else if (c === '{') {
      if (braces++ === 0) brace = at;
    } else if (c === '}') {
      if (braces > 0 && --braces === 0) add({ prelude: css.slice(start, brace), body: css.slice(brace + 1, at) }, at + 1);
    } else if (c === ';' && braces === 0 && brackets === 0) add({ prelude: css.slice(start, at), body: null }, at + 1);
  }
  if (braces === 0) add({ prelude: css.slice(start), body: null }, css.length);
  return found;
}
