// The words that go out with a release. Good enough to publish as they are, and easy to change.
import { LANGS, pickText, type ItemKind, type Lang, type LocalizedText, type ReleasePreview } from '@zero1/core';
import { pluralForm, translate, type PluralPhrase } from '@zero1/i18n';
import type { ChangeGroup } from './changes.ts';
import { NEW_FOR_CHILDREN, NOTES, TITLES, W } from './words.ts';

export interface Words {
  title: LocalizedText;
  notes: LocalizedText;
}

/** Names that are listed one by one. The others are counted. */
const NAMED = 4;

const capital = (text: string, lang: Lang) => text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
const inEveryLanguage = (write: (lang: Lang) => string): LocalizedText => Object.fromEntries(LANGS.map((lang) => [lang, write(lang)]));

export function suggestWords(preview: ReleasePreview, groups: readonly ChangeGroup[]): Words {
  if (preview.nextRelease === 1) return { title: { ...TITLES.first }, notes: {} };
  const count = (kind: ItemKind, type: 'added' | 'changed') => groups.find((group) => group.kind === kind)?.counts[type] ?? 0;
  const newPacks = preview.packs.filter((pack) => pack.change === 'new');

  // Children read the title, so their Arabic keeps every vowel mark.
  const title = (lang: Lang) => {
    const say = (text: LocalizedText | string, values?: Record<string, string | number>) => translate(text, { lang, tashkeel: true }, values);
    const number = (phrase: PluralPhrase, n: number) => say(pluralForm(phrase, n, lang), { count: n });
    if (newPacks.length > 0) return say(TITLES.pack, { name: newPacks.slice(0, 2).map((pack) => pickText(pack.name, lang)).join(say(W.and)) });
    const news = (Object.keys(NEW_FOR_CHILDREN) as (keyof typeof NEW_FOR_CHILDREN)[]).filter((kind) => count(kind, 'added') > 0);
    if (news.length === 0) return say(TITLES.better);
    return capital(news.slice(0, 2).map((kind) => number(NEW_FOR_CHILDREN[kind], count(kind, 'added'))).join(say(W.and)), lang);
  };

  // Grown-ups read the notes.
  const notes = (lang: Lang) => {
    const say = (text: LocalizedText | string, values?: Record<string, string | number>) => translate(text, { lang, tashkeel: false }, values);
    const list = (names: string[]) => {
      const rest = names.length - NAMED;
      return names.slice(0, NAMED).join(say(W.comma)) + (rest > 0 ? say(pluralForm(NOTES.rest, rest, lang), { count: rest }) : '');
    };
    const added = (kind: ItemKind) => (groups.find((group) => group.kind === kind)?.changes ?? []).filter((change) => change.type === 'added').map((change) => pickText(change.name, lang));
    const improved = groups.reduce((sum, group) => sum + group.counts.changed, 0);
    return [
      newPacks.length > 0 && say(NOTES.packs, { names: list(newPacks.map((pack) => pickText(pack.name, lang))) }),
      ...(['activity', 'sequence', 'mission', 'resource'] as const).map((kind) => added(kind).length > 0 && say(NOTES[kind], { names: list(added(kind)) })),
      improved > 0 && say(NOTES.improved),
    ]
      .filter(Boolean)
      .join(' ');
  };
  return { title: inEveryLanguage(title), notes: inEveryLanguage(notes) };
}
