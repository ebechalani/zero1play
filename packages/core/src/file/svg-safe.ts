import { fromBase64Url } from '../util/hash.ts';
import { cleanDeclarations, cleanStylesheet, isSafeCss } from './css-safe.ts';
import { staysWithin, type Part } from './expansion.ts';
import { imageSize, MAX_PIXELS } from './image-size.ts';
import { sniffMime } from './sniff.ts';
import { SVG_ANIMATIONS, SVG_ATTRIBUTES, SVG_ELEMENTS, TEXT_ATTRIBUTES, UNDRAWN_ELEMENTS } from './svg-names.ts';
import { readXml, XmlError, type XmlAttribute, type XmlProblem, type XmlToken } from './xml.ts';

export type SvgProblem = XmlProblem | 'not-svg' | 'too-big';

export type SvgResult =
  | {
      ok: true;
      svg: string;
      /**
       * What was taken out for safety, such as `<script>`, `onload` or
       * `href="https://…"`. Leftovers of drawing programs that nobody sees go
       * without a mention.
       */
      removed: string[];
    }
  | { ok: false; reason: SvgProblem };

const MAX_LENGTH = 20_000_000;
/** Shapes to draw once every internal reference is followed. */
const MAX_DRAWN = 500_000;
const MAX_NAMESPACES = 100;
/** Enough to see what kind of file it was. */
const MAX_REPORTED = 50;

/**
 * Makes an SVG picture from anywhere safe to keep and to show.
 *
 * A strict XML reader reads the picture, and it is written again from lists of
 * what is known to be harmless. So there is nothing to outsmart: scripts, event
 * handlers, web pages, links and files from elsewhere are simply not on the
 * lists. Artwork from Illustrator, Figma and Inkscape looks the same afterwards,
 * and cleaning a clean picture changes nothing.
 */
export function sanitizeSvg(text: string): SvgResult {
  if (text.length > MAX_LENGTH) return { ok: false, reason: 'too-big' };
  const cleaner = new SvgCleaner();
  try {
    for (const token of readXml(text)) cleaner.add(token);
    return cleaner.finish();
  } catch (error) {
    if (error instanceof XmlError) return { ok: false, reason: error.problem };
    throw error;
  }
}

const SVG = 'http://www.w3.org/2000/svg';
const XLINK = 'http://www.w3.org/1999/xlink';
const XHTML = 'http://www.w3.org/1999/xhtml';

/** Addresses by prefix. The empty prefix is for names without one. */
type Namespaces = ReadonlyMap<string, string>;
/** Pictures copied out of a web page often lack these two declarations. */
const ASSUMED: Namespaces = new Map([['', SVG], ['xlink', XLINK]]);

type OpenTag = XmlToken & { type: 'open' };

interface Frame {
  name: string;
  namespaces: Namespaces;
  part: Part;
  /** The text inside a `<style>`, which is judged as a whole. */
  css: string[] | null;
}

class SvgCleaner {
  private readonly out: string[] = [];
  private readonly open: Frame[] = [];
  /** Written last, when it is known which namespaces the picture needs. */
  private root: { part: Part; attributes: Map<string, string>; empty: boolean } | null = null;
  private usesXlink = false;
  /** How many open elements belong to something that is left out. */
  private skipped = 0;

  private drawn = 0;
  private readonly parts = new Map<string, Part>();
  private readonly references: string[] = [];

  private readonly removed = new Set<string>();
  private readonly report = (what: string): void => {
    if (this.removed.size === MAX_REPORTED) return;
    const line = what.replace(/\s+/g, ' ').trim();
    this.removed.add(line.length > 80 ? `${line.slice(0, 79)}…` : line);
  };

  add(token: XmlToken): void {
    if (token.type === 'instruction') {
      if (token.name === 'xml-stylesheet') this.report('<?xml-stylesheet?>');
    } else if (this.skipped > 0) {
      if (token.type === 'open' && !token.empty) this.skipped++;
      else if (token.type === 'close') this.skipped--;
    } else if (token.type === 'open') this.start(token);
    else if (token.type === 'close') this.end();
    else this.write(token.value);
  }

  finish(): SvgResult {
    if (!this.root) return { ok: false, reason: 'not-svg' };
    const { part, attributes, empty } = this.root;
    if (!staysWithin(MAX_DRAWN, part, this.parts, this.references)) return { ok: false, reason: 'too-complex' };
    const missing = new Map<string, string>();
    if (!attributes.has('xmlns')) missing.set('xmlns', SVG);
    if (this.usesXlink && !attributes.has('xmlns:xlink')) missing.set('xmlns:xlink', XLINK);
    const svg = writeTag('svg', new Map([...missing, ...attributes]), empty) + this.out.join('');
    return { ok: true, svg, removed: [...this.removed] };
  }

  private start(tag: OpenTag): void {
    const parent = this.open.at(-1);
    const namespaces = declaredIn(tag.attributes, parent?.namespaces ?? ASSUMED);
    const name = this.allowedName(tag, namespaces);
    if (!name || parent?.css) {
      if (!tag.empty) this.skipped = 1;
      return;
    }

    const part: Part = { size: this.drawn++, from: this.references.length, to: 0 };
    const attributes = new Map<string, string>();
    for (const attribute of tag.attributes) {
      const kept = this.allowedAttribute(name, attribute, namespaces);
      if (kept) attributes.set(...kept);
    }
    this.usesXlink ||= attributes.has('xlink:href');
    if (this.root) this.out.push(writeTag(name, attributes, tag.empty));
    else this.root = { part, attributes, empty: tag.empty };

    const id = attributes.get('id');
    if (id && !this.parts.has(id)) this.parts.set(id, part);
    if (tag.empty) this.measure(part);
    else this.open.push({ name, namespaces, part, css: name === 'style' ? [] : null });
  }

  private write(text: string): void {
    const { css } = this.open.at(-1)!;
    if (css) css.push(text);
    else this.out.push(escapeText(text));
  }

  private end(): void {
    const { name, part, css } = this.open.pop()!;
    if (css) this.out.push(escapeText(cleanStylesheet(css.join(''), this.report)));
    this.out.push(`</${name}>`);
    this.measure(part);
  }

  /** While an element is open, `size` holds how many came before it. */
  private measure(part: Part): void {
    part.size = this.drawn - part.size;
    part.to = this.references.length;
  }

  /** The name to write, or null when an element is left out with everything inside it. */
  private allowedName(tag: OpenTag, namespaces: Namespaces): string | null {
    const [prefix, name] = splitName(tag.name);
    const namespace = namespaces.get(prefix);
    if (namespace !== SVG) {
      if (namespace === XHTML) this.report(`<${name}>`);
      return null;
    }
    if (!this.root) return name === 'svg' ? name : null;
    // Links lead nowhere, but what they surround is part of the picture.
    if (name === 'a') return 'g';

    const valueOf = (key: string) => tag.attributes.find((attribute) => attribute.name === key)?.value ?? '';
    if (SVG_ANIMATIONS.has(name) && !SVG_ATTRIBUTES.has(valueOf('attributeName'))) {
      this.report(`<${name} attributeName="${valueOf('attributeName')}">`);
      return null;
    }
    if (SVG_ELEMENTS.has(name)) return name;
    // Illustrator keeps a copy for itself in a foreignObject that browsers never show.
    const unseen = UNDRAWN_ELEMENTS.has(name) || (name === 'foreignObject' && valueOf('requiredExtensions') !== '');
    if (!unseen) this.report(`<${name}>`);
    return null;
  }

  /** The name and value to write, or null when an attribute is left out. */
  private allowedAttribute(element: string, { name, value }: XmlAttribute, namespaces: Namespaces): [string, string] | null {
    const [prefix, local] = splitName(name);
    if (name === 'xmlns') return this.root ? null : [name, SVG];
    if (prefix === 'xmlns') return !this.root && value === XLINK ? ['xmlns:xlink', XLINK] : null;
    if (name === 'href') return this.isAllowedLink(element, value) ? [name, value] : null;
    if (local === 'href' && namespaces.get(prefix) === XLINK) return this.isAllowedLink(element, value) ? ['xlink:href', value] : null;
    if (prefix !== '' && prefix !== 'xml') return null;

    if (TEXT_ATTRIBUTES.has(name) || name.startsWith('aria-')) return [name, value];
    if (/^on/i.test(name)) this.report(name);
    if (name !== 'style' && !SVG_ATTRIBUTES.has(name)) return null;
    if (name !== 'style' && !isSafeCss(value)) {
      this.report(`${name}="${value}"`);
      return null;
    }
    const css = name === 'style' ? cleanDeclarations(value, this.report) : value;
    for (const [, id] of css.matchAll(/url\(\s*["']?#([^"')]+)/gi)) this.references.push(decodeId(id.trim()));
    return [name, css];
  }

  /** Only addresses inside the picture and embedded photos stay. */
  private isAllowedLink(element: string, link: string): boolean {
    const [, id] = /^[ \t\r\n]*#([^]*)$/.exec(link) ?? [];
    if (id !== undefined) {
      // Animations, and texts that follow a line, mention a shape without drawing it again.
      if (/^(?:use|feImage|pattern|filter|linearGradient|radialGradient)$/.test(element)) this.references.push(decodeId(id));
      return true;
    }
    if (/^(?:image|feImage)$/.test(element) && isEmbeddedPhoto(link)) return true;
    this.report(`href="${link}"`);
    return false;
  }
}

function splitName(name: string): [prefix: string, local: string] {
  const colon = name.indexOf(':');
  return [name.slice(0, Math.max(0, colon)), name.slice(colon + 1)];
}

function declaredIn(attributes: XmlAttribute[], outer: Namespaces): Namespaces {
  const own = attributes.filter(({ name }) => name === 'xmlns' || name.startsWith('xmlns:'));
  if (own.length === 0) return outer;
  const all = new Map(outer);
  for (const { name, value } of own) all.set(name.slice('xmlns:'.length), value);
  if (all.size > MAX_NAMESPACES) throw new XmlError('too-complex', 'Too many namespaces');
  return all;
}

function isEmbeddedPhoto(link: string): boolean {
  const start = /^\s*data:image\/(?:png|jpe?g|webp);base64,/i.exec(link);
  if (!start) return false;
  let bytes;
  try {
    bytes = fromBase64Url(link.slice(start[0].length));
  } catch {
    return false;
  }
  const mime = sniffMime(bytes);
  if (mime !== 'image/png' && mime !== 'image/jpeg' && mime !== 'image/webp') return false;
  const size = imageSize(bytes, mime);
  return size !== null && size.width * size.height <= MAX_PIXELS;
}

/** References may be written like web addresses: `#my%20shape`. */
function decodeId(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function writeTag(name: string, attributes: ReadonlyMap<string, string>, empty: boolean): string {
  let text = `<${name}`;
  for (const [key, value] of attributes) text += ` ${key}="${escapeText(value).replace(/"/g, '&quot;')}"`;
  return `${text}${empty ? '/>' : '>'}`;
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/]]>/g, ']]&gt;');
}
