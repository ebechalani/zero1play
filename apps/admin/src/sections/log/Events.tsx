import { createContext, Fragment, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Icon, Mascot, type IconName } from '@zero1/art';
import { ITEM_KINDS, type ItemKind } from '@zero1/core';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Button, EmptyState, SelectField, Skeleton } from '@zero1/ui';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S } from '../../app/strings.ts';
import { KINDS } from '../../parts/strings.ts';
import { MOST_ENTRIES, type DeletedItem } from '../releases/deleted.ts';
import { ItemLook } from '../releases/ItemLook.tsx';
import { useShown } from '../releases/ItemRow.tsx';
import { COUNTED } from '../releases/kinds.ts';
import { More } from '../releases/More.tsx';
import { ReleaseRing } from '../releases/ReleaseRing.tsx';
import { dayText, timeText } from '../releases/when.ts';
import { byDay, groupEntries, itemsOf, matchesFilter, releaseOf, type AuditAction, type LogEvent, type LogFilter } from './events.ts';
import { ACTIONS, L, LP } from './strings.ts';
import { useAnswer } from './useAnswer.ts';

const FIRST = 30;

const ICONS: Record<AuditAction, IconName> = {
  create: 'plus', update: 'edit', remove: 'trash', restore: 'undo', upload: 'upload', publish: 'publish', 'restore-release': 'undo', preview: 'play', 'sign-in': 'profile', 'sign-out': 'logout',
};
const SENTENCES: Record<Exclude<AuditAction, 'restore-release'>, Phrase> = {
  create: L.create, update: L.update, remove: L.remove, restore: L.restore, upload: L.upload, publish: L.publish, preview: L.preview, 'sign-in': L.signIn, 'sign-out': L.signOut,
};

/** What is deleted now, by kind and id. */
const Gone = createContext<ReadonlyMap<string, DeletedItem>>(new Map());

export function Events() {
  const { t, n, lang } = useLocale();
  const { backend } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(FIRST);
  const { value, error, isLoading, ask } = useAnswer(
    useCallback(async () => {
      const [found, removed] = await Promise.all([backend.audit(MOST_ENTRIES), backend.removed()]);
      return { entries: found, gone: new Map(removed.map((item) => [`${item.kind}:${item.id}`, item])) };
    }, [backend]),
  );
  const entries = value?.entries;
  const [who, kind, action] = ['who', 'kind', 'action'].map((key) => params.get(key) ?? '');
  const isFiltered = Boolean(who || kind || action);
  const set = (key: keyof LogFilter) => (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setShown(FIRST);
  };

  const people = useMemo(() => [...new Set(entries?.map((entry) => entry.who))].sort((a, b) => a.localeCompare(b)), [entries]);
  const kinds = useMemo(() => ITEM_KINDS.filter((kind) => entries?.some((entry) => entry.kind === kind)), [entries]);
  const actions = useMemo(() => (Object.keys(ACTIONS) as AuditAction[]).filter((action) => entries?.some((entry) => entry.action === action)), [entries]);
  const events = useMemo(() => groupEntries((entries ?? []).filter((entry) => matchesFilter(entry, { who, kind, action }))), [entries, who, kind, action]);

  if (!value || !entries) {
    return error ? (
      <EmptyState illustration={<Mascot who="one" expression="surprised" />} title={t(explain(error))} action={<Button icon="refresh" loading={isLoading} onClick={ask}>{t(S.tryAgain)}</Button>} />
    ) : (
      <Skeleton lines={8} />
    );
  }
  if (entries.length === 0) return <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(L.empty)} text={t(L.emptyText)} />;
  /** Where the log is cut off. Whatever was going on there, there may be more of it. */
  const cut = entries.length < MOST_ENTRIES ? undefined : entries.at(-1);
  const days = byDay(events.slice(0, shown), (at) => dayText(at, lang));
  return (
    <Gone value={value.gone}>
      <div className="log">
        <div className="log-tools">
          <SelectField label={t(L.person)} hideLabel icon="profile" value={who} onChange={set('who')} options={[{ value: '', label: t(L.everybody) }, ...people.map((name) => ({ value: name, label: name }))]} />
          <SelectField label={t(L.kind)} hideLabel icon="category" value={kind} onChange={set('kind')} options={[{ value: '', label: t(L.everyKind) }, ...kinds.map((one) => ({ value: one, label: t(KINDS[one]) }))]} />
          <SelectField label={t(L.action)} hideLabel icon="edit" value={action} onChange={set('action')} options={[{ value: '', label: t(L.everyAction) }, ...actions.map((one) => ({ value: one, label: t(ACTIONS[one]) }))]} />
          {isFiltered && (
            <Button variant="quiet" icon="close" onClick={() => setParams({}, { replace: true })}>
              {t(L.clear)}
            </Button>
          )}
        </div>
        {events.length === 0 && <EmptyState illustration={<Mascot who="one" expression="thinking" />} title={t(L.nothing)} text={t(L.nothingText)} />}
        {days.map(({ day, events: ofDay }) => (
          <section key={day}>
            <h2>{day}</h2>
            <ol>
              {ofDay.map((event) => (
                <li key={event.id}>
                  <EventRow event={event} isCut={event.entries.at(-1) === cut} />
                </li>
              ))}
            </ol>
          </section>
        ))}
        {events.length > shown ? (
          <Button icon="chevron-down" onClick={() => setShown(shown + FIRST)}>
            {t(L.older)}
          </Button>
        ) : (
          events.length > 0 && <p className="quiet">{cut ? t(L.limit, { count: n(MOST_ENTRIES) }) : t(L.end)}</p>
        )}
      </div>
    </Gone>
  );
}

const LOOKS = 8;
const NAMED = 3;
/** Somebody may add hundreds of things at once. */
const OPENED = { first: 60, step: 240 };

function EventRow({ event, isCut }: { event: LogEvent; isCut: boolean }) {
  const { t, tn, n, lang } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [shown, setShown] = useState(OPENED.first);
  const { who, action, kind, entries } = event;
  const ids = itemsOf(event);
  const person = <b dir="auto">{who}</b>;

  if (action === 'publish' || action === 'restore-release') {
    const { release, from } = releaseOf(entries[0].detail);
    const phrase = action === 'publish' ? L.publish : from === null ? L.restoreRelease : L.restoreReleaseFrom;
    return (
      <a className="log-event" data-release href="#/releases?part=earlier">
        <ReleaseRing state="live" number={release} />
        <span className="log-text">
          <span>
            <Sentence phrase={phrase} values={{ who: person, number: <b>{n(release ?? 0)}</b>, from: <b>{n(from ?? 0)}</b> }} />
          </span>
        </span>
        <time dateTime={event.at}>{timeText(event.at, lang)}</time>
      </a>
    );
  }
  const names = action === 'upload' ? entries.flatMap(({ detail }) => detail ?? []) : [];
  const what = tn(action === 'upload' ? LP.files : kind ? COUNTED[kind] : LP.things, ids.length, { count: `${n(ids.length)}${isCut ? '+' : ''}` });
  const isFew = ids.length <= NAMED;
  // There is one of these, without a name of its own.
  const isTheOne = kind === 'difficulty';
  return (
    <div className="log-event" data-quiet={ids.length === 0 || undefined}>
      <span className="log-person" data-action={action}>
        <span aria-hidden>{who.slice(0, 1).toLocaleUpperCase()}</span>
        <Icon name={ICONS[action]} />
      </span>
      <div className="log-text">
        <p>
          <Sentence phrase={SENTENCES[action]} values={{ who: person, what: isTheOne ? <ItemName kind={kind} id={ids[0]} as={t(L.levels)} /> : <b>{what}</b> }} />
          {isFew && kind && !isTheOne && (
            <>
              {lang === 'fr' ? '\u00A0: ' : ': '}
              {ids.map((id, i) => (
                <Fragment key={id}>
                  {i > 0 && (lang === 'ar' ? '، ' : ', ')}
                  <ItemName kind={kind} id={id} />
                </Fragment>
              ))}
            </>
          )}
          {isFew && names.length > 0 && `${lang === 'fr' ? '\u00A0: ' : ': '}${names.join(lang === 'ar' ? '، ' : ', ')}`}
        </p>
        {!isFew && kind && !isOpen && (
          <span className="log-looks">
            {ids.slice(0, LOOKS).map((id) => (
              <SmallLook key={id} kind={kind} id={id} />
            ))}
          </span>
        )}
        {!isFew && (
          <Button size="sm" variant="quiet" icon={isOpen ? 'chevron-up' : 'chevron-down'} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
            {t(isOpen ? L.hideItems : L.showItems)}
          </Button>
        )}
        {isOpen && (
          <>
            <ul className="log-names">
              {kind ? ids.slice(0, shown).map((id) => <li key={id}><ItemName kind={kind} id={id} withLook /></li>) : names.slice(0, shown).map((name, i) => <li key={i}>{name}</li>)}
            </ul>
            <More of={ids.length} shown={shown} {...OPENED} onShow={setShown} />
          </>
        )}
      </div>
      <time dateTime={event.at}>{timeText(event.at, lang)}</time>
    </div>
  );
}

/** An item as it is today, or as it was when somebody deleted it. */
function useToday(kind: ItemKind, id: string) {
  const item = useStore(useWorkspace(), (state) => state.items.get(kind)?.get(id));
  const was = useContext(Gone).get(`${kind}:${id}`);
  return { isGone: !item, ...useShown({ kind, id, item, was }) };
}

const SmallLook = ({ kind, id }: { kind: ItemKind; id: string }) => <ItemLook kind={kind} item={useToday(kind, id).look} />;

function ItemName({ kind, id, as, withLook = false }: { kind: ItemKind; id: string; as?: string; withLook?: boolean }) {
  const { t } = useLocale();
  const { isGone, look, name, href } = useToday(kind, id);
  return (
    <a className="log-name" href={href} data-gone={isGone || undefined}>
      {withLook && <ItemLook kind={kind} item={look} />}
      <span>
        <bdi>{as ?? name}</bdi>
        {isGone && <small> ({t(L.gone)})</small>}
      </span>
    </a>
  );
}

/** A sentence whose blanks are filled with more than text. */
function Sentence({ phrase, values }: { phrase: Phrase; values: Record<string, ReactNode> }) {
  const { t } = useLocale();
  return t(phrase)
    .split(/(\{\w+\})/)
    .map((part, i) => <Fragment key={i}>{part.startsWith('{') ? values[part.slice(1, -1)] : part}</Fragment>);
}
