/*
 * A small, strict XML reader for foreign SVG files. It runs without a DOM.
 *
 * It stops at the first thing that is not well-formed. That is the point: the
 * sanitiser rebuilds a picture from what this reader saw, so nothing is left in
 * it that a browser could understand differently.
 */

export type XmlProblem = 'broken' | 'entities' | 'too-complex';

export class XmlError extends Error {
  readonly problem: XmlProblem;
  constructor(problem: XmlProblem, message: string) {
    super(message);
    this.name = 'XmlError';
    this.problem = problem;
  }
}

export interface XmlAttribute {
  name: string;
  /** With every entity replaced, which is what a browser acts on. */
  value: string;
}

/** Comments and the document type are read but not reported. An `empty` tag has no matching `close`. */
export type XmlToken =
  | { type: 'open'; name: string; attributes: XmlAttribute[]; empty: boolean }
  | { type: 'close'; name: string }
  | { type: 'text'; value: string }
  | { type: 'instruction'; name: string };

/** Browsers give up at about the same depth. */
const MAX_DEPTH = 250;
const MAX_ELEMENTS = 100_000;
const MAX_ENTITIES = 100;
const MAX_ENTITY_LENGTH = 1000;
/** How many characters declared entities may add to one document. */
const MAX_EXPANSION = 100_000;

// eslint-disable-next-line no-control-regex -- finding them is the purpose
const NOT_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/;
const NAME = /[A-Za-z_\u0080-\ufffd][\w.:\u0080-\ufffd-]*/y;
const ENTITY = /<!ENTITY\s+([A-Za-z_][\w.-]*)\s+(?:"([^"]*)"|'([^']*)')\s*>/y;
const PREDEFINED: [string, string][] = [['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"]];

/** The text of an XML file, whichever of the usual encodings it uses. Null when the bytes are not text. */
export function decodeXml(bytes: Uint8Array): string | null {
  const start = String.fromCharCode(...bytes.subarray(0, 200));
  const encoding = start.startsWith('\xff\xfe') ? 'utf-16le' : start.startsWith('\xfe\xff') ? 'utf-16be' : 'utf-8';
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    // Old versions of Illustrator write Latin-1, and say so.
    const latin = /^<\?xml[^>]*encoding=["'](?:iso-8859-1|windows-1252)["']/i.test(start);
    return latin ? new TextDecoder('windows-1252').decode(bytes) : null;
  }
}

/** Reads a document from start to end. Throws an `XmlError` as soon as something is wrong. */
export function* readXml(text: string): Generator<XmlToken, void> {
  if (NOT_XML.test(text)) broken('a control character');
  const entities = createEntities();
  const open: string[] = [];
  let elements = 0;
  let at = text.startsWith('\ufeff') ? 1 : 0;

  while (at < text.length) {
    if (text[at] !== '<') {
      const next = text.indexOf('<', at);
      const end = next === -1 ? text.length : next;
      const raw = text.slice(at, end);
      if (open.length > 0) yield { type: 'text', value: entities.replace(raw) };
      else if (/[^ \t\r\n]/.test(raw)) broken('text outside the picture');
      at = end;
    } else if (text.startsWith('<!--', at)) {
      at = past(text, '-->', at + 4);
    } else if (text.startsWith('<?', at)) {
      const end = past(text, '?>', at + 2);
      yield { type: 'instruction', name: /^[^\s?]*/.exec(text.slice(at + 2, end))![0] };
      at = end;
    } else if (text.startsWith('<![CDATA[', at) && open.length > 0) {
      const end = past(text, ']]>', at + 9);
      yield { type: 'text', value: text.slice(at + 9, end - 3) };
      at = end;
    } else if (text.startsWith('<!DOCTYPE', at) && elements === 0) {
      at = pastDocumentType(text, at + 9, entities.declare);
    } else if (text.startsWith('</', at)) {
      const end = past(text, '>', at);
      const name = text.slice(at + 2, end - 1).trimEnd();
      if (name !== open.pop()) broken(`an unexpected </${name.slice(0, 40)}>`);
      yield { type: 'close', name };
      at = end;
    } else {
      if (open.length === 0 && elements > 0) broken('more than one document');
      if (++elements > MAX_ELEMENTS) throw new XmlError('too-complex', 'Too many elements');
      const { token, end } = readTag(text, at, entities.replace);
      if (!token.empty && open.push(token.name) > MAX_DEPTH) throw new XmlError('too-complex', 'Nested too deeply');
      yield token;
      at = end;
    }
  }
  if (elements === 0 || open.length > 0) broken('the end is missing');
}

function broken(what: string): never {
  throw new XmlError('broken', `Not well-formed: ${what}`);
}

/** The position after the next `mark`. */
function past(text: string, mark: string, from: number): number {
  const at = text.indexOf(mark, from);
  if (at === -1) broken(`${mark} is missing`);
  return at + mark.length;
}

function pastSpace(text: string, from: number): number {
  let at = from;
  while (text[at] === ' ' || text[at] === '\n' || text[at] === '\t' || text[at] === '\r') at++;
  return at;
}

function readName(text: string, at: number): string {
  NAME.lastIndex = at;
  return NAME.exec(text)?.[0] ?? broken('a name is missing');
}

function readTag(text: string, start: number, replace: (raw: string) => string): { token: XmlToken & { type: 'open' }; end: number } {
  const name = readName(text, start + 1);
  const attributes: XmlAttribute[] = [];
  const seen = new Set<string>();
  let at = start + 1 + name.length;
  for (;;) {
    const next = pastSpace(text, at);
    if (text[next] === '>') return { token: { type: 'open', name, attributes, empty: false }, end: next + 1 };
    if (text.startsWith('/>', next)) return { token: { type: 'open', name, attributes, empty: true }, end: next + 2 };
    if (next === at) broken('attributes without a space between them');

    const key = readName(text, next);
    if (seen.has(key)) broken('the same attribute twice');
    seen.add(key);
    const equals = pastSpace(text, next + key.length);
    const quote = pastSpace(text, equals + 1);
    if (text[equals] !== '=' || (text[quote] !== '"' && text[quote] !== "'")) broken('an attribute without a quoted value');
    at = past(text, text[quote], quote + 1);
    const raw = text.slice(quote + 1, at - 1);
    if (raw.includes('<')) broken('a < inside an attribute');
    attributes.push({ name: key, value: replace(raw) });
  }
}

/**
 * Illustrator declares its namespaces as entities, so plain ones are understood.
 * Everything else that a document type can do (load files, build entities out of
 * entities) only serves attacks and is refused.
 */
function createEntities() {
  const known = new Map(PREDEFINED);
  let added = 0;

  const character = (reference: string): string => {
    const [, hex, decimal] = /^#(?:x([\da-fA-F]{1,6})|(\d{1,7}))$/.exec(reference) ?? broken('a wrong character reference');
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    const allowed = code < 0x20 ? [9, 10, 13].includes(code) : code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) && code !== 0xfffe && code !== 0xffff;
    return allowed ? String.fromCodePoint(code) : broken('a character that is not allowed');
  };

  return {
    declare(name: string, value: string): void {
      if (/[&%<]/.test(value) || value.length > MAX_ENTITY_LENGTH || known.size > MAX_ENTITIES) {
        throw new XmlError('entities', `The entity ${name.slice(0, 40)} is not plain text`);
      }
      // The first declaration counts.
      if (!known.has(name)) known.set(name, value);
    },
    replace(raw: string): string {
      if (!raw.includes('&')) return raw;
      return raw.replace(/&([^&;\s]*)(;?)/g, (_, name: string, end: string) => {
        if (!end) broken('a loose &');
        if (name.startsWith('#')) return character(name);
        const value = known.get(name) ?? broken(`the unknown entity ${name.slice(0, 40)}`);
        added += value.length;
        if (added > MAX_EXPANSION) throw new XmlError('entities', 'Entities make the document too long');
        return value;
      });
    },
  };
}

type Declare = (name: string, value: string) => void;

function pastDocumentType(text: string, start: number, declare: Declare): number {
  let at = start;
  while (at < text.length && text[at] !== '>') at = text[at] === '[' ? pastDeclarations(text, at + 1, declare) : pastPiece(text, at);
  return past(text, '>', at);
}

/** The position after one character, or after a whole text in quotes. */
function pastPiece(text: string, at: number): number {
  return text[at] === '"' || text[at] === "'" ? past(text, text[at], at + 1) : at + 1;
}

function pastDeclarations(text: string, start: number, declare: Declare): number {
  let at = start;
  for (;;) {
    at = pastSpace(text, at);
    if (text[at] === ']') return at + 1;
    if (text.startsWith('<!--', at)) at = past(text, '-->', at + 4);
    else if (text.startsWith('<?', at)) at = past(text, '?>', at + 2);
    else if (text.startsWith('<!ENTITY', at)) {
      ENTITY.lastIndex = at;
      const found = ENTITY.exec(text);
      if (!found) throw new XmlError('entities', 'An entity points outside the document');
      declare(found[1], found[2] ?? found[3]);
      at += found[0].length;
    } else if (/^<!(?:ELEMENT|ATTLIST|NOTATION)\s/.test(text.slice(at, at + 12))) {
      while (at < text.length && text[at] !== '>') at = pastPiece(text, at);
      at = past(text, '>', at);
    } else if (text[at] === '%') throw new XmlError('entities', 'The document type uses parameter entities');
    else broken('an unknown declaration');
  }
}
