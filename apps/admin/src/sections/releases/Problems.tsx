import { useState } from 'react';
import { Icon } from '@zero1/art';
import type { AdminItem, SaveInput } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, LinkButton, useToast } from '@zero1/ui';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import { useAttempt } from '../../app/errors.ts';
import { editorPath } from '../../app/nav.ts';
import { nameOf } from '../../app/workspace.ts';
import { KINDS } from '../../parts/strings.ts';
import { BringBack } from './BringBack.tsx';
import { keyOfDeleted, lastVersionsOf } from './deleted.ts';
import { ItemLook } from './ItemLook.tsx';
import { useShown } from './ItemRow.tsx';
import { Line } from './Line.tsx';
import type { Trouble } from './repairs.ts';
import { R, RP } from './strings.ts';

const FIRST = 6;
const HEADINGS = { error: 'release-stops', warning: 'release-warnings' } as const;

/** What stops a release lies open. What only deserves a look is one line, until somebody wants to know more. */
export function Problems({ troubles, level }: { troubles: readonly Trouble[]; level: Trouble['level'] }) {
  const { t, tn } = useLocale();
  const headline = useHeadline();
  const [isUnfolded, setIsUnfolded] = useState(level === 'error');
  const [isOpen, setIsOpen] = useState(false);
  const all = troubles.filter((trouble) => trouble.level === level);
  if (all.length === 0) return null;
  const shown = isOpen ? all : all.slice(0, FIRST);
  const id = HEADINGS[level];
  return (
    <section className="troubles" data-level={level} aria-labelledby={id}>
      {level === 'error' ? (
        <header className="troubles-head">
          <Icon name="error" />
          <div>
            <h2 id={id}>{t(R.stops)}</h2>
            <p>{t(R.stopsText)}</p>
          </div>
        </header>
      ) : (
        <h2 id={id}>
          <button type="button" className="troubles-head" aria-expanded={isUnfolded} onClick={() => setIsUnfolded(!isUnfolded)}>
            <Icon name="warning" />
            <span>
              {t(R.look)}
              <small>{isUnfolded ? t(R.lookText) : <Line parts={all.slice(0, FIRST).map(headline)} />}</small>
            </span>
            <Icon name="chevron-down" className="troubles-arrow" />
          </button>
        </h2>
      )}
      {isUnfolded && (
        <ul>
          {shown.map((trouble, i) => {
            const about = trouble.type === 'deleted' ? trouble.was : trouble.type === 'nameless' ? { kind: 'name', id: trouble.lang } : trouble.item;
            return (
              <li key={about ? `${trouble.type}:${about.kind}:${about.id}` : i} className="trouble">
                {trouble.type === 'draft' && <DraftRow {...trouble} />}
                {trouble.type === 'deleted' && <DeletedRow {...trouble} />}
                {trouble.type === 'nameless' && <NamelessRow {...trouble} />}
                {trouble.type === 'other' && <OtherRow {...trouble} />}
              </li>
            );
          })}
        </ul>
      )}
      {isUnfolded && all.length > FIRST && (
        <Button size="sm" variant="quiet" icon={isOpen ? 'chevron-up' : 'chevron-down'} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? t(R.showLess) : tn(RP.showAll, all.length - shown.length)}
        </Button>
      )}
    </section>
  );
}

/** A trouble in a few words. */
function useHeadline() {
  const { t, n } = useLocale();
  const nameOfItem = useNameOfItem();
  const lastVersions = useStore(lastVersionsOf(useWorkspace().backend));
  return (trouble: Trouble): string => {
    if (trouble.type === 'nameless') return `${t(NAMELESS[trouble.lang])} (${n(trouble.users.length)})`;
    const about = trouble.type === 'deleted' ? lastVersions.get(keyOfDeleted(trouble.was)) : (trouble.item ?? trouble.users[0]);
    if (about) return nameOfItem(about);
    return trouble.type === 'other' ? t(trouble.messages[0]) : trouble.type === 'deleted' ? trouble.was.name : '';
  };
}

const useNameOfItem = () => {
  const { t } = useLocale();
  return (item: AdminItem) => t(nameOf(item.kind, item.data)) || item.id;
};

/** Something that is still a draft although finished things need it. */
function DraftRow({ item, drafts, users }: Extract<Trouble, { type: 'draft' }>) {
  const { t, tn } = useLocale();
  const nameOfItem = useNameOfItem();
  const workspace = useWorkspace();
  const attempt = useAttempt();
  const toast = useToast();
  const [isBusy, setIsBusy] = useState(false);

  const makeReady = async () => {
    setIsBusy(true);
    // Each one as it is by now: somebody else may still be working on it, or was faster here as well.
    const newest = () => drafts.flatMap(({ kind, id }) => (workspace.item(kind, id) as AdminItem | undefined) ?? []);
    const asReady = ({ kind, id, data, inCore, version }: AdminItem): SaveInput => ({ kind, id, data, inCore, status: 'published', baseVersion: version });
    const saved = await attempt(() => workspace.change(() => newest().filter(({ status }) => status === 'draft').map(asReady)));
    setIsBusy(false);
    if (saved && saved.length > 0) toast.success(saved.length === 1 ? t(R.isReady, { name: nameOfItem(saved[0]) }) : tn(RP.ready, saved.length));
  };
  return (
    <>
      <ItemLook kind={item.kind} item={item} />
      <div className="trouble-text">
        <strong>
          {nameOfItem(item)} <small>{t(KINDS[item.kind])}</small>
        </strong>
        <p>{users.length > 0 ? tn(RP.draftNeeded, users.length) : t(R.isDraft)}</p>
      </div>
      <div className="trouble-actions">
        <Button size="sm" variant="primary" icon="check" loading={isBusy} onClick={() => void makeReady()}>
          {tn(RP.makeReady, drafts.length)}
        </Button>
        <Open item={item} />
      </div>
      <Users users={users} />
    </>
  );
}

/** Something that was deleted although other things need it. */
function DeletedRow({ was, users }: Extract<Trouble, { type: 'deleted' }>) {
  const { t, tn } = useLocale();
  const { kind, id } = was;
  const { look, name } = useShown({ kind, id, was });
  return (
    <>
      <ItemLook kind={kind} item={look} />
      <div className="trouble-text">
        <strong>
          {name} <small>{t(KINDS[kind])}</small>
        </strong>
        <p>{users.length > 0 ? tn(RP.deletedNeeded, users.length) : t(R.wasDeleted)}</p>
      </div>
      <div className="trouble-actions">
        <BringBack item={was} name={name} variant="primary" />
      </div>
      <Users users={users} />
    </>
  );
}

/** Pictures that a child who plays in this language meets under a foreign name. */
function NamelessRow({ lang, users }: Extract<Trouble, { type: 'nameless' }>) {
  const { t } = useLocale();
  return (
    <>
      <span className="item-look" aria-hidden>
        <Icon name="translate" />
      </span>
      <div className="trouble-text">
        <strong>{t(NAMELESS[lang])}</strong>
        <p>{t(R.namelessText)}</p>
      </div>
      <div className="trouble-actions">
        <LinkButton size="sm" variant="secondary" icon="translate" href={`#/library?missing=name-${lang}`}>
          {t(R.translate)}
        </LinkButton>
      </div>
      <Users users={users} />
    </>
  );
}
const NAMELESS = { en: R.namelessEn, fr: R.namelessFr, ar: R.namelessAr };

/** Whatever has to be looked at, in the words of the check. */
function OtherRow({ item, messages, users }: Extract<Trouble, { type: 'other' }>) {
  const { t } = useLocale();
  const nameOfItem = useNameOfItem();
  return (
    <>
      <ItemLook kind={item?.kind ?? users[0]?.kind ?? 'resource'} item={item ?? users[0]} />
      <div className="trouble-text">
        {item && (
          <strong>
            {nameOfItem(item)} <small>{t(KINDS[item.kind])}</small>
          </strong>
        )}
        {messages.map((message, i) => (
          <p key={i}>{t(message)}</p>
        ))}
        {users.length > 0 && <p>{t(R.usedBy)}</p>}
      </div>
      {item && (
        <div className="trouble-actions">
          <Open item={item} />
        </div>
      )}
      <Users users={users} />
    </>
  );
}

function Open({ item: { kind, id } }: { item: AdminItem }) {
  const { t } = useLocale();
  return (
    <LinkButton size="sm" variant="secondary" icon="edit" href={`#${editorPath(kind, id)}`}>
      {t(R.open)}
    </LinkButton>
  );
}

const FEW = 4;

/** Who waits for it, each leading to its page. */
function Users({ users }: { users: readonly AdminItem[] }) {
  const { t, n } = useLocale();
  const nameOfItem = useNameOfItem();
  const [isOpen, setIsOpen] = useState(false);
  if (users.length === 0) return null;
  const isLong = users.length > FEW + 1;
  const shown = isLong && !isOpen ? users.slice(0, FEW) : users;
  return (
    <span className="trouble-users">
      {shown.map((user) => (
        <a key={`${user.kind}:${user.id}`} href={`#${editorPath(user.kind, user.id)}`}>
          {nameOfItem(user)}
        </a>
      ))}
      {isLong && (
        <button type="button" aria-expanded={isOpen} title={isOpen ? undefined : t(R.showAllUsers)} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? t(R.showLess) : `+ ${n(users.length - FEW)}`}
        </button>
      )}
    </span>
  );
}
