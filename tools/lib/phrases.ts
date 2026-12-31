// Every text of the app, read from its source code. The portal offers them for rewording, and must
// not load the whole app for that: the texts are spread over all of its screens.
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSync, type Plugin } from 'vite';
import { FORMS as KINSHIP } from '@zero1/engines/family/forms.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import type { Phrase } from '@zero1/i18n';

const ROOT = join(import.meta.dirname, '../..');
const SOURCES = ['apps/play/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'];
/** Tests, and what only the workbench shows. */
const NOT_IN_THE_APP = /\.(test|demo)\.|[\\/](demo|harness)[\\/]/;
const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;

type Texts = Pick<Phrase, 'en' | 'fr' | 'ar'>;
/** Texts that are put together while the app runs, by the name of their feature. */
const COMPUTED: Record<string, () => Record<string, Texts>> = {
  engine: () => Object.fromEntries(Object.entries(ENGINES).map(([id, { name }]) => [id, { en: '', fr: '', ar: '', ...name }])),
  ...Object.fromEntries(Object.entries(KINSHIP).map(([owner, texts]) => [`family.${owner}`, () => texts])),
};

interface Node {
  type: string;
  [key: string]: unknown;
}

/** What a piece of code says when it is written out. Anything that would have to be computed is undefined. */
function valueOf(node: Node): unknown {
  if (node.type === 'Literal') return node.value;
  if (node.type === 'TemplateLiteral' && (node.expressions as Node[]).length === 0) return (node.quasis as { value: { cooked: string } }[])[0].value.cooked;
  // `{ … } satisfies Record<…>` says the same as `{ … }`.
  if (node.type === 'TSSatisfiesExpression' || node.type === 'TSAsExpression') return valueOf(node.expression as Node);
  if (node.type !== 'ObjectExpression') return undefined;
  const entries = (node.properties as Node[]).map(({ key, value, computed }): [unknown, unknown] => {
    if (!key || computed) return [undefined, undefined];
    return [(key as Node).type === 'Identifier' ? (key as Node).name : valueOf(key as Node), valueOf(value as Node)];
  });
  return entries.flat().includes(undefined) ? undefined : Object.fromEntries(entries as [string, unknown][]);
}

function* callsIn(node: unknown): Generator<Node> {
  if (typeof node !== 'object' || node === null) return;
  if ((node as Node).type === 'CallExpression') yield node as Node;
  for (const child of Object.values(node)) yield* callsIn(child);
}

/** The texts that a file declares with `defineStrings` and `definePlural`. */
export function phrasesIn(source: string, file: string): Phrase[] {
  if (!/\bdefine(Strings|Plural)\(/.test(source)) return [];
  return [...callsIn(parseSync(file, source).program)].flatMap((call): Phrase[] => {
    const { name } = call.callee as { name?: string };
    if (name !== 'defineStrings' && name !== 'definePlural') return [];
    const [id, written] = (call.arguments as Node[]).map(valueOf);
    const texts = written ?? COMPUTED[id as string]?.();
    if (typeof id !== 'string' || !texts) throw new Error(`${file}: the texts of "${String(id)}" are not written out there. Write them out, or say in tools/lib/phrases.ts how they are made.`);
    if (name === 'defineStrings') return Object.entries(texts as Record<string, Texts>).map(([key, text]) => ({ id: `${id}.${key}`, ...text }));
    const { en, fr, ar } = texts as Record<keyof Texts, Record<string, string | undefined>>;
    return FORMS.flatMap((form) => (en[form] || fr[form] || ar[form] ? [{ id: `${id}.${form}`, en: en[form] ?? '', fr: fr[form] ?? '', ar: ar[form] ?? '', form }] : []));
  });
}

/** All of them, and the files they stand in. */
export function readPhrases(): { phrases: Phrase[]; files: string[] } {
  const found = globSync(SOURCES, { cwd: ROOT })
    .filter((file) => !NOT_IN_THE_APP.test(file))
    .sort()
    .map((file) => ({ file: join(ROOT, file), phrases: phrasesIn(readFileSync(join(ROOT, file), 'utf8'), file) }))
    .filter(({ phrases }) => phrases.length > 0);
  return { phrases: found.flatMap(({ phrases }) => phrases), files: found.map(({ file }) => file) };
}

/**
 * The portal gets the texts from `app-phrases.ts`, which reads them just like this. Browsers cannot
 * read source code, so Vite puts the finished list in the place of that file.
 */
export function phrases(): Plugin {
  const ID = '\0zero1-phrases';
  return {
    name: 'zero1-phrases',
    enforce: 'pre',
    resolveId: (source) => (source.endsWith('/app-phrases.ts') ? ID : undefined),
    load(id) {
      if (id !== ID) return;
      const { phrases, files } = readPhrases();
      for (const file of files) this.addWatchFile(file);
      return `export default ${JSON.stringify(phrases)}`;
    },
  };
}
