import { useEffect, useMemo, useState } from 'react';
import { Img, Mascot, type MascotProps } from '@zero1/art';
import type { FileRef, ItemKind, Resource, SaveInput } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, formatBytes, LinkButton, ProgressBar } from '@zero1/ui';
import { useStore } from 'zustand';
import { useItems, useWorkspace } from '../app/context.tsx';
import { explain } from '../app/errors.ts';
import { COUNTED } from '../sections/releases/kinds.ts';
import { collectionUrl, filesOf } from './collection.ts';
import { starterImportOf, type StarterState } from './importer.ts';
import './sky.css';
import './starter.css';
import { P, S } from './strings.ts';

/**
 * What there is to show: `offer` for a few new things, `interrupted` for an import that has
 * not come to its end, `ready` right after it has, `nothing` when all is well.
 */
type StarterView = 'unknown' | 'none' | 'offer' | 'moving' | 'interrupted' | 'ready' | 'nothing';

const DECLINED = 'zero1-collection-declined';
/** The offer comes back when the collection has something that it did not have then. */
const signOf = (missing: readonly SaveInput[]) => missing.map(({ kind, id }) => `${kind}:${id}`).sort().join(' ');

function viewOf({ phase, collection, missing, hasAdded, error }: StarterState, isDeclined: boolean): StarterView {
  if (phase === 'running' || phase === 'stopping') return 'moving';
  if (phase === 'complete') return hasAdded ? 'ready' : 'nothing';
  if (phase !== 'incomplete') return phase;
  if (hasAdded || error !== null) return 'interrupted';
  if (isDeclined) return 'nothing';
  // Less than half of it is no library that lacks something, but an import that stopped.
  return missing.length < collection.length && missing.length > collection.length / 2 ? 'interrupted' : 'offer';
}

/** What is known about the Zero1 collection. Looks once, and only when a page wants to know. */
export function useStarter() {
  const workspace = useWorkspace();
  const starter = starterImportOf(workspace);
  const state = useStore(starter);
  const [declined, setDeclined] = useState(() => localStorage.getItem(DECLINED));
  const sign = useMemo(() => signOf(state.missing), [state.missing]);
  useEffect(() => void starter.look(), [starter]);

  const close = () => starter.setState({ hasAdded: false, error: null });
  const decline = () => {
    localStorage.setItem(DECLINED, sign);
    setDeclined(sign);
    close();
  };
  return { ...state, view: viewOf(state, declined === sign), start: starter.start, stop: starter.stop, look: starter.look, close, decline };
}
type StarterProps = { starter: ReturnType<typeof useStarter> };

/** "12 pictures, 3 activities", the most interesting kinds first. */
function useSummary() {
  const { tn, lang } = useLocale();
  return (items: readonly SaveInput[], most: number) => {
    const counts = new Map<ItemKind, number>();
    for (const { kind } of items) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    const known = (['resource', 'activity', 'sequence', 'mission', 'world', 'pack', 'reward'] as const).filter((kind) => counts.has(kind)).slice(0, most);
    if (known.length === 0) return tn(P.things, items.length);
    return known.map((kind) => tn(COUNTED[kind], counts.get(kind)!)).join(lang === 'ar' ? '، ' : ', ');
  };
}

/** The first thing that somebody with a new library sees. */
export function Welcome({ starter: { collection, start, error } }: StarterProps) {
  const { t, lang } = useLocale();
  const summary = useSummary();
  const bytes = useMemo(() => filesOf(collection).reduce((sum, file) => sum + file.bytes, 0), [collection]);
  return (
    <section className="starter-welcome sky">
      <Fan collection={collection} />
      <div className="starter-words">
        <h2>{t(S.title)}</h2>
        <p>{t(S.text)}</p>
        <p className="starter-summary">
          <b>{summary(collection, 4)}</b>
          <span>{t(S.size, { size: formatBytes(bytes, lang) })}</span>
        </p>
        {error !== null && <p className="starter-error">{t(explain(error))}</p>}
        <div className="starter-actions">
          <Button variant="primary" size="lg" icon="download" onClick={() => void start()}>
            {t(error === null ? S.add : S.goOn)}
          </Button>
          <LinkButton href="#/library">{t(S.ownWay)}</LinkButton>
        </div>
      </div>
    </section>
  );
}

const FAN = ['cow', 'rocket', 'apple', 'robot', 'cedar', 'octopus', 'castle', 'bus', 'sun', 'parrot', 'cake', 'guitar'];

/** A handful of pictures from the collection, as they lie beside the portal. */
function Fan({ collection }: { collection: readonly SaveInput[] }) {
  const pictures = useMemo(() => {
    const all = collection.filter((item): item is SaveInput<'resource'> => item.kind === 'resource' && Boolean((item.data as Resource).image) && (item.data as Resource).kind !== 'background');
    const known = FAN.flatMap((id) => all.find((item) => item.id === id) ?? []);
    return [...known, ...all.filter((item) => !known.includes(item))].slice(0, FAN.length);
  }, [collection]);
  return (
    <div className="starter-fan" aria-hidden>
      {pictures.map(({ id, data }) => (
        <span key={id}>
          <Img src={collectionUrl(data.image as FileRef)} alt="" />
        </span>
      ))}
    </div>
  );
}

/** The import as it goes, takes a break or comes to its end. */
export function StarterScene({ starter }: StarterProps) {
  const { t, n } = useLocale();
  const { view, phase, collection, missing, share, error, start, stop, close, decline } = starter;
  const progress = <ProgressBar label={t(phase === 'stopping' ? S.stopping : S.progressLabel)} detail={t(S.progress, { done: n(collection.length - missing.length), all: n(collection.length) })} value={share} />;
  const looks: Record<'moving' | 'interrupted' | 'ready', MascotProps> = {
    moving: { who: 'zero', expression: 'walking' },
    interrupted: { who: 'one', expression: 'encouraging' },
    ready: { who: 'one', expression: 'celebrating' },
  };
  if (view !== 'moving' && view !== 'interrupted' && view !== 'ready') return null;
  return (
    <section className="starter-scene sky" data-view={view}>
      <Mascot key={view} {...looks[view]} />
      <div className="starter-words">
        <h1>{t(view === 'moving' ? S.running : view === 'ready' ? S.ready : S.goOnTitle)}</h1>
        {view === 'interrupted' && error !== null && <p className="starter-error">{t(explain(error))}</p>}
        <p role={view === 'ready' ? 'status' : undefined}>{t(view === 'moving' ? S.runningText : view === 'ready' ? S.readyText : S.goOnText)}</p>
        {view !== 'ready' && progress}
        {view === 'moving' && <Arrivals />}
        <div className="starter-actions">
          {view === 'moving' && (
            <Button icon="pause" loading={phase === 'stopping'} onClick={stop}>
              {t(S.stop)}
            </Button>
          )}
          {view === 'interrupted' && (
            <>
              <Button variant="primary" icon="play" onClick={() => void start()}>
                {t(S.goOn)}
              </Button>
              <Button variant="quiet" onClick={decline}>
                {t(S.notNow)}
              </Button>
            </>
          )}
          {view === 'ready' && (
            <>
              <LinkButton variant="primary" icon="image" href="#/library">
                {t(S.lookAround)}
              </LinkButton>
              <LinkButton variant="secondary" icon="publish" href="#/releases">
                {t(S.firstRelease)}
              </LinkButton>
              <Button variant="quiet" onClick={close}>
                {t(S.close)}
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

const ARRIVALS = 10;

/** The pictures that came last. */
function Arrivals() {
  const library = useLibrary();
  const pictures = useItems('resource');
  const newest = useMemo(
    () => pictures.filter(({ data }) => data.image && data.kind !== 'background').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, ARRIVALS),
    [pictures],
  );
  return (
    <div className="starter-arrivals" aria-hidden>
      {Array.from({ length: ARRIVALS }, (_, i) => (
        <span key={newest[i]?.id ?? i}>{newest[i] && <Picture resource={library.resource(newest[i].id)} alt="" still />}</span>
      ))}
    </div>
  );
}

/** One line for a newer collection: a few things that this library does not have. */
export function StarterOffer({ starter: { missing, start, decline } }: StarterProps) {
  const { t } = useLocale();
  const summary = useSummary();
  return (
    <section className="starter-offer">
      <Mascot who="one" expression="explaining" still />
      <div className="starter-words">
        <h2>{t(S.moreTitle)}</h2>
        <p>{t(S.moreText, { what: summary(missing, 3) })}</p>
      </div>
      <div className="starter-actions">
        <Button icon="plus" onClick={() => void start()}>
          {t(S.addMissing)}
        </Button>
        <Button variant="quiet" onClick={decline}>
          {t(S.notNow)}
        </Button>
      </div>
    </section>
  );
}

/** An empty library in a portal that came without the collection, or that cannot read it. */
export function NoStarter({ starter: { error, look } }: StarterProps) {
  const { t } = useLocale();
  return (
    <EmptyState
      illustration={<Mascot who="zero" expression="waving" />}
      title={t(error ? S.lookFailed : S.none)}
      text={t(error ? explain(error) : S.noneText)}
      action={
        error ? (
          <Button icon="refresh" onClick={() => void look()}>
            {t(S.lookAgain)}
          </Button>
        ) : (
          <LinkButton variant="primary" icon="image" href="#/library">
            {t(S.openLibrary)}
          </LinkButton>
        )
      }
    />
  );
}
