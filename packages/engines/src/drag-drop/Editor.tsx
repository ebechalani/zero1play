// The teacher's list of things that belong together.
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@zero1/art';
import { PICTURE_KINDS, type Library } from '@zero1/core';
import { Picture, type ContentEditorProps } from '@zero1/engine-sdk';
import { definePlural, defineStrings, useLocale } from '@zero1/i18n';
import { Button, IconButton } from '@zero1/ui';
import { isPicture } from '../kit/pictures.ts';
import './editor.css';
import { idsIn, MAX_PAIRS, pairIssues, relatedPairs, type DragConfig } from './logic.ts';

type Pair = DragConfig['pairs'][number];

const S = defineStrings('drag-drop.editor', {
  pairs: { en: 'Pairs', fr: 'Paires', ar: 'الأزواج' },
  about: { en: 'Children drag the first picture onto the second one.', fr: 'Les enfants glissent la première image sur la seconde.', ar: 'يسحب الأطفال الصورة الأولى إلى الصورة الثانية.' },
  add: { en: 'Add a pair', fr: 'Ajouter une paire', ar: 'إضافة زوج' },
  suggest: { en: 'Suggest pairs', fr: 'Proposer des paires', ar: 'اقتراح أزواج' },
  noIdea: { en: 'No more suggestions. Choose two pictures yourself.', fr: 'Aucune autre proposition. Choisissez deux images vous-même.', ar: 'لا مزيد من الاقتراحات. اختر صورتين بنفسك.' },
  chooseTwo: { en: 'Two pictures that belong together', fr: 'Deux images qui vont ensemble', ar: 'صورتان متناسبتان' },
  chooseOne: { en: 'Another picture for this pair', fr: 'Une autre image pour cette paire', ar: 'صورة أخرى لهذا الزوج' },
  change: { en: 'Change "{name}"', fr: 'Changer « {name} »', ar: 'تغيير "{name}"' },
  up: { en: 'Move up', fr: 'Monter', ar: 'نقل إلى أعلى' },
  down: { en: 'Move down', fr: 'Descendre', ar: 'نقل إلى أسفل' },
  remove: { en: 'Remove this pair', fr: 'Retirer cette paire', ar: 'إزالة هذا الزوج' },
  both: { en: '{a} and {b}', fr: '{a} et {b}', ar: '{a} و{b}' },
  moved: { en: '{pair}: now number {n} of {count}', fr: '{pair} : maintenant numéro {n} sur {count}', ar: '{pair}: الآن في المرتبة {n} من {count}' },
  removed: { en: '{pair}: removed', fr: '{pair} : paire retirée', ar: '{pair}: تمت الإزالة' },
  lost: { en: 'Missing picture', fr: 'Image introuvable', ar: 'صورة مفقودة' },
  missing: { en: 'A picture is missing. Touch it to choose another one.', fr: 'Une image est introuvable. Touchez-la pour en choisir une autre.', ar: 'هناك صورة مفقودة. المسها لاختيار صورة أخرى.' },
  same: { en: 'Both pictures are the same. Choose two different ones.', fr: 'Les deux images sont identiques. Choisissez-en deux différentes.', ar: 'الصورتان متطابقتان. اختر صورتين مختلفتين.' },
  again: { en: 'This pair is already in the list.', fr: 'Cette paire est déjà dans la liste.', ar: 'هذا الزوج موجود في القائمة.' },
});
const ADDED = definePlural('drag-drop.editor.added', {
  en: { one: '{count} pair added', other: '{count} pairs added' },
  fr: { one: '{count} paire ajoutée', other: '{count} paires ajoutées' },
  ar: { one: 'أضيف زوج واحد', two: 'أضيف زوجان', few: 'أضيفت {count} أزواج', many: 'أضيف {count} زوجًا', other: 'أضيف {count} زوج' },
});

/** So many suggestions at once can still be read. */
const SUGGESTIONS = 4;

/** Pairs that belong together, of pictures that have none: first within the pictures of this game, then with others of the same kind. */
function suggestionsFor({ items, pairs }: DragConfig, library: Library, refused: ReadonlySet<string>): Pair[] {
  const paired = idsIn(pairs);
  const near = new Set([...items, ...paired].map((id) => library.resource(id)?.category));
  const free = library.resources().filter((resource) => isPicture(resource) && !paired.includes(resource.id) && !refused.has(resource.id));
  const own = relatedPairs(free.filter(({ id }) => items.includes(id)));
  const rank = ({ id, category }: (typeof free)[number]) => (items.includes(id) ? 0 : near.has(category) ? 1 : 2);
  const others = relatedPairs(free.filter(({ id }) => !idsIn(own).includes(id)).sort((one, other) => rank(one) - rank(other)));
  return [...own, ...others].slice(0, SUGGESTIONS);
}

/** What is wrong with a pair. The game leaves out pairs with a missing picture. */
function problemOf({ a, b }: Pair, before: readonly Pair[], library: Library) {
  if (!library.resource(a) || !library.resource(b)) return S.missing;
  if (a === b) return S.same;
  return before.some((pair) => (pair.a === a && pair.b === b) || (pair.a === b && pair.b === a)) ? S.again : undefined;
}

export const Editor = (props: ContentEditorProps<DragConfig>) => (props.config.mode === 'pairs' ? <PairEditor {...props} /> : null);

function PairEditor({ config, onChange, library, contentLang, pick }: ContentEditorProps<DragConfig>) {
  const { t, tn, n } = useLocale();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  /** What has just happened. Only what cannot be seen in the list is written on the screen. */
  const [status, setStatus] = useState({ text: '', isShown: false });
  /** Pictures of pairs that were removed. They are not suggested again. */
  const refused = useRef(new Set<string>());
  /** Buttons that may get the focus when the list has changed. The first one that can be pressed gets it. */
  const next = useRef<string[]>([]);
  /** New pairs join at the end, which may be out of sight. */
  const isLonger = useRef(false);
  useLayoutEffect(() => {
    const button = next.current.map((selector) => box.current!.querySelector<HTMLElement>(`${selector}:not(:disabled)`)).find((found) => found !== null);
    next.current = [];
    button?.focus();
    if (isLonger.current) box.current!.querySelector('li:last-child')?.scrollIntoView({ block: 'nearest' });
    isLonger.current = false;
  });

  const { pairs } = config;
  const nameOf = (id: string) => t(library.resource(id)?.name) || t(S.lost);
  const nameOfPair = ({ a, b }: Pair) => t(S.both, { a: nameOf(a), b: nameOf(b) });
  const tool = (row: number, name: string) => `li:nth-child(${row + 1}) [data-tool="${name}"]`;

  /** The pictures of the game follow: those of new pairs join them, those of lost pairs leave. */
  const change = (changed: Pair[], happened = '') => {
    const [before, after] = [idsIn(pairs), idsIn(changed)];
    onChange({ ...config, pairs: changed, items: [...new Set([...config.items.filter((id) => after.includes(id) || !before.includes(id)), ...after])] });
    setStatus({ text: happened, isShown: false });
  };
  const append = (added: Pair[]) => {
    if (added.length === 0) return setStatus({ text: t(S.noIdea), isShown: true });
    isLonger.current = true;
    change([...pairs, ...added], tn(ADDED, added.length));
  };
  const add = async () => {
    const [a, b] = (await pick({ title: S.chooseTwo, kinds: PICTURE_KINDS, min: 2, max: 2 })) ?? [];
    if (a && b) append([{ a, b }]);
  };
  const replace = async (row: number, side: keyof Pair) => {
    const old = pairs[row]![side];
    const [chosen] = (await pick({ title: S.chooseOne, kinds: PICTURE_KINDS, min: 1, max: 1, selected: library.resource(old) ? [old] : [] })) ?? [];
    if (chosen) change(pairs.map((pair, i) => (i === row ? { ...pair, [side]: chosen } : pair)));
  };
  const remove = (row: number) => {
    const pair = pairs[row]!;
    for (const id of idsIn([pair])) refused.current.add(id);
    next.current = [tool(row, 'remove'), tool(row - 1, 'remove'), '[data-tool="add"]'];
    change(pairs.filter((_, i) => i !== row), t(S.removed, { pair: nameOfPair(pair) }));
  };
  const move = (row: number, step: -1 | 1) => {
    const to = row + step;
    if (to < 0 || to >= pairs.length) return;
    const pair = pairs[row]!;
    next.current = step < 0 ? [tool(to, 'up'), tool(to, 'down')] : [tool(to, 'down'), tool(to, 'up')];
    change(pairs.filter((_, i) => i !== row).toSpliced(to, 0, pair), t(S.moved, { pair: nameOfPair(pair), n: n(to + 1), count: n(pairs.length) }));
  };
  const press = (event: KeyboardEvent, row: number) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    move(row, event.key === 'ArrowUp' ? -1 : 1);
  };

  const issue = pairIssues(config, { resource: (id) => library.resource(id), lang: contentLang })[0];
  const isFull = pairs.length >= MAX_PAIRS;
  return (
    <div ref={box} className="dd-editor">
      <header>
        <h3>{t(S.pairs)}</h3>
        {pairs.length > 0 && <span>{n(pairs.length)}</span>}
        <p>{t(S.about)}</p>
      </header>
      <div className="dd-editor-more">
        <Button icon="plus" size="sm" disabled={isFull} data-tool="add" onClick={() => void add()}>
          {t(S.add)}
        </Button>
        <Button icon="magic" size="sm" disabled={isFull} onClick={() => append(suggestionsFor(config, library, refused.current).slice(0, MAX_PAIRS - pairs.length))}>
          {t(S.suggest)}
        </Button>
        <p role="status" className={status.isShown ? undefined : 'sr-only'}>
          {status.text}
        </p>
      </div>
      {issue && <Note text={t(issue.message)} />}
      {pairs.length > 0 && (
        <ul>
          {pairs.map((pair, row) => {
            const problem = problemOf(pair, pairs.slice(0, row), library);
            const nameId = `${id}${row}`;
            return (
              // By its number, so that the button that opened the picker is still there when the focus comes back to it.
              <li key={row}>
                <div className="dd-editor-pair">
                  {(['a', 'b'] as const).map((side) => (
                    <button key={side} type="button" aria-label={t(S.change, { name: nameOf(pair[side]) })} onClick={() => void replace(row, side)}>
                      <Picture resource={library.resource(pair[side])} still alt="" />
                      <span id={nameId + side}>{nameOf(pair[side])}</span>
                    </button>
                  ))}
                  <Icon name="heart" />
                </div>
                <div className="dd-editor-tools" onKeyDown={(event) => press(event, row)}>
                  <IconButton icon="arrow-up" size="sm" label={t(S.up)} keys="↑" disabled={row === 0} data-tool="up" aria-describedby={`${nameId}a ${nameId}b`} onClick={() => move(row, -1)} />
                  <IconButton icon="arrow-down" size="sm" label={t(S.down)} keys="↓" disabled={row === pairs.length - 1} data-tool="down" aria-describedby={`${nameId}a ${nameId}b`} onClick={() => move(row, 1)} />
                  <IconButton icon="trash" size="sm" label={t(S.remove)} data-tool="remove" aria-describedby={`${nameId}a ${nameId}b`} onClick={() => remove(row)} />
                </div>
                {problem && <Note text={t(problem)} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const Note = ({ text }: { text: string }) => (
  <p className="dd-editor-note">
    <Icon name="warning" />
    {text}
  </p>
);
