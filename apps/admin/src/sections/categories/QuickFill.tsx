import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Icon, Mascot } from '@zero1/art';
import type { AdminItem, Attribute, Resource } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, Segmented, SelectField, Spinner } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { atTheTop, useGrowing } from '../library/shelf.ts';
import { Look } from '../library/Tiles.tsx';
import { readingOn } from '../themes/colors.ts';
import { Basket, colorOf } from './Basket.tsx';
import { answerOf, countAnswers, usualCategories } from './facts.ts';
import { P, S } from './strings.ts';
import { useAnswers } from './useAnswers.ts';
import { useTileKeys } from './useTileKeys.ts';

type Thing = AdminItem<'resource'>;
const EVERYWHERE = 'all';
const USUAL = 'usual';

/**
 * All things of a category next to each other. One chooses an answer, as one takes a brush, and touches everything it is
 * right for. The tiles stay where they are meanwhile, so nothing jumps away under the hand.
 */
export function QuickFill({ fact }: { fact: Attribute }) {
  const { t, tn, n, lang } = useLocale();
  const { categories } = useLibrary().catalog;
  const things = useItems('resource');
  const { waiting, give, state, retry } = useAnswers(fact.id);
  const [brush, setBrush] = useState(fact.values[0].id);
  // What is usual is not decided anew with every touch.
  const [usual] = useState(() => usualCategories(fact, things));
  const [place, setPlace] = useState(usual.size > 0 ? USUAL : EVERYWHERE);
  const [view, setView] = useState<'without' | 'all'>('without');
  const [spot] = useState(atTheTop);

  const answer = (thing: Thing): string | null => (waiting.has(thing.id) ? waiting.get(thing.id)! : answerOf(fact, thing.data));
  const counts = useMemo(() => new Map(countAnswers(fact, things)), [fact, things]);
  for (const [id, given] of waiting) {
    const before = things.find((thing) => thing.id === id);
    const old = before && answerOf(fact, before.data);
    if (old) counts.set(old, counts.get(old)! - 1);
    if (given) counts.set(given, (counts.get(given) ?? 0) + 1);
  }

  const isHere = ({ data: { category } }: Thing) => place === EVERYWHERE || (place === USUAL ? usual.has(category) : category === place);
  const [held, setHeld] = useState<{ key: string; ids: readonly string[] }>({ key: '', ids: [] });
  const key = `${place} ${view}`;
  const collect = () => {
    const at = new Map(fact.values.map(({ id }, i) => [id, i]));
    const shelf = new Map(categories.map(({ id }, i) => [id, i]));
    const rank = (thing: Thing) => at.get(answer(thing) ?? '') ?? -1;
    const place = ({ data }: Thing) => shelf.get(data.category) ?? categories.length;
    const found = things.filter((thing) => isHere(thing) && (view === 'all' || !answer(thing)));
    // Equal answers lie together, so the one that is wrong catches the eye.
    found.sort((a, b) => rank(a) - rank(b) || place(a) - place(b) || t(a.data.name).localeCompare(t(b.data.name), lang));
    setHeld({ key, ids: found.map(({ id }) => id) });
  };
  if (held.key !== key) collect();
  const byId = useMemo(() => new Map(things.map((thing) => [thing.id, thing])), [things]);
  const tiles = held.ids.flatMap((id) => byId.get(id) ?? []);
  const { count, end } = useGrowing(tiles.length, held, spot);
  const { list, stop, keys } = useTileKeys<HTMLUListElement>();
  const touch = (event: MouseEvent) => {
    const thing = byId.get((event.target as Element).closest('button')?.dataset.thing ?? '');
    if (thing) give(thing.id, answer(thing) === brush ? null : brush);
  };
  const without = things.filter((thing) => isHere(thing) && !answer(thing)).length;
  const done = view === 'without' ? tiles.filter((thing) => answer(thing)).length : 0;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || (event.target as Element).closest('input, select, textarea, [role="dialog"]')) return;
      const value = fact.values[Number(event.key) - 1];
      if (value) setBrush(value.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fact]);

  // The baskets stay below the head of the page, which has two lines on a phone.
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const head = document.querySelector<HTMLElement>('.item-head');
    if (!head) return;
    const observer = new ResizeObserver(() => box.current?.style.setProperty('--head', `${head.offsetHeight}px`));
    observer.observe(head);
    return () => observer.disconnect();
  }, []);

  const places = useMemo(() => {
    const missing = (id: string) => things.filter(({ data }) => data.category === id && !answerOf(fact, data)).length;
    const used = categories.filter(({ id }) => things.some(({ data }) => data.category === id));
    const option = ({ id, name }: (typeof categories)[number]) => ({ value: id, label: `${t(name) || id} (${n(missing(id))})` });
    const [own, others] = [used.filter(({ id }) => usual.has(id)), used.filter(({ id }) => !usual.has(id))];
    return [
      { value: EVERYWHERE, label: t(S.wholeLibrary) },
      ...(own.length > 0 ? [{ value: USUAL, label: t(S.allOfUsual) }, { label: t(S.usual), options: own.map(option) }] : []),
      { label: t(S.others), options: others.map(option) },
    ];
  }, [things, categories, fact, usual, t, n]);
  const answers = useMemo(() => new Map(fact.values.map((value, i) => [value.id, { name: t(value.name) || t(S.noName), color: colorOf(value, i) }])), [fact, t]);

  return (
    <div ref={box} className="fill">
      <p className="quiet">{t(S.fillText)}</p>
      <div className="fill-reach">
        <div className="fill-baskets" role="group" aria-label={t(S.answers)}>
          {fact.values.map((value, i) => (
            <button key={value.id} type="button" aria-pressed={value.id === brush} aria-keyshortcuts={i < 9 ? String(i + 1) : undefined} onClick={() => setBrush(value.id)}>
              <Basket answer={value} index={i} />
              <strong>{t(value.name) || t(S.noName)}</strong>
              <small>{n(counts.get(value.id) ?? 0)}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="fill-tools">
        <SelectField label={t(S.where)} hideLabel icon="category" value={place} onChange={setPlace} options={places} />
        <Segmented
          hideLabel
          label={t(S.show)}
          value={view}
          onChange={setView}
          options={[
            { value: 'without', label: `${t(S.without)} (${n(without)})` },
            { value: 'all', label: t(S.everything) },
          ]}
        />
        {state && <SaveSign state={state} onRetry={retry} />}
        {done > 0 && (
          <Button size="sm" icon="check" onClick={collect}>
            {tn(P.tidy, done)}
          </Button>
        )}
      </div>
      {tiles.length === 0 ? (
        <EmptyState illustration={<Mascot who="one" expression="celebrating" />} title={t(S.complete)} text={t(S.completeText)} />
      ) : (
        <ul ref={list} className="fill-tiles" onClick={touch} {...keys}>
          {tiles.slice(0, count).map((thing, i) => {
            const given = answer(thing);
            const { name = null, color = null } = answers.get(given ?? '') ?? {};
            return <Tile key={thing.id} data={thing.data} answer={name} color={color} isBrush={given === brush} isStop={i === stop} />;
          })}
        </ul>
      )}
      <div ref={end} />
    </div>
  );
}

interface TileProps {
  data: Resource;
  /** What its answer is called, and the colour of its basket. */
  answer: string | null;
  color: string | null;
  isBrush: boolean;
  isStop: boolean;
}

/** The list hears the touch, so a tile is only drawn again when it looks different. */
const Tile = memo(function Tile({ data, answer, color, isBrush, isStop }: TileProps) {
  const { t } = useLocale();
  const name = t(data.name) || data.id;
  return (
    <li>
      <button
        type="button"
        data-thing={data.id}
        tabIndex={isStop ? 0 : -1}
        aria-pressed={isBrush}
        aria-label={`${name}: ${answer ?? t(S.noAnswer)}`}
        data-answered={answer !== null || undefined}
        style={color ? ({ '--answer': color, '--on-answer': readingOn(color).text === 'ink' ? 'var(--color-ink)' : 'var(--color-white)' } as CSSProperties) : undefined}
      >
        <span className="fill-look">
          <Look resource={data} />
        </span>
        <strong>{name}</strong>
        <span className="fill-answer">{answer}</span>
      </button>
    </li>
  );
});

function SaveSign({ state, onRetry }: { state: 'saved' | 'saving' | 'failed'; onRetry(): void }) {
  const { t } = useLocale();
  return (
    <span className="fill-state" role="status" data-state={state}>
      {state === 'saving' ? <Spinner /> : <Icon name={state === 'saved' ? 'check' : 'warning'} />}
      {t({ saved: S.allSaved, saving: S.saving, failed: S.notSaved }[state])}
      {state === 'failed' && (
        <Button size="sm" onClick={onRetry}>
          {t(S.tryAgain)}
        </Button>
      )}
    </span>
  );
}
