import { useState } from 'react';
import type { Resource } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { IconButton, LocalizedField, Panel } from '@zero1/ui';
import { useLocation, useNavigate } from 'react-router';
import { useWorkspace } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { useDraft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { shelf, useFromTop } from './shelf.ts';
import { useFilePlaces } from './windowFiles.ts';
import { Arrivals, useArrivals } from './thing/arrivals.ts';
import { Aside } from './thing/Aside.tsx';
import { Faces } from './thing/Faces.tsx';
import { Facts } from './thing/Facts.tsx';
import { Looks } from './thing/Looks.tsx';
import { Animation, Film } from './thing/Moving.tsx';
import { Names } from './thing/Names.tsx';
import { NewThing } from './thing/NewThing.tsx';
import { Place } from './thing/Place.tsx';
import { Scene } from './thing/Scene.tsx';
import { Sounds } from './thing/Sounds.tsx';
import { S } from './thing/strings.ts';
import './library.css';
import './thing/thing.css';

export function Screen() {
  const { id, isNew } = useItemId('pic');
  const [start, setStart] = useState<Resource | null>(null);
  if (isNew && start?.id !== id) return <NewThing id={id} onStart={setStart} />;
  return <ThingPage key={id} id={id} start={start?.id === id ? start : undefined} />;
}

/** Everything about one thing of the library. Which parts there are depends on its kind. */
function ThingPage({ id, start }: { id: string; start: Resource | undefined }) {
  const { t } = useLocale();
  const { draft, add } = useArrivals(useDraft('resource', id, start && (() => start)));
  useFilePlaces();
  // Going from one thing to the next, one looks at the same place: all the voices, one after another.
  useFromTop(!useStep());
  if (!draft) return <NotFound back="/library" />;
  const { data, change } = draft;
  const { kind, rig } = data;
  const isSound = kind === 'sound';
  const isFilm = kind === 'video';
  const isScene = kind === 'background';
  const isToy = !isSound && !isFilm && !isScene;
  const part = { data, onChange: change };
  const page = (
    <ItemPage draft={draft} back={shelf.back} title={t(data.name) || t(S.noName)} askCore actions={<Neighbours id={id} />} aside={<Aside {...part} status={draft.status} />} className="library-thing">
      {isSound && <Sounds {...part} />}
      {isFilm && <Film {...part} />}
      {isScene && <Scene {...part} />}
      {(isToy || isFilm) && !rig && <Looks {...part} />}
      {kind === 'character' && <Faces {...part} />}
      <Names {...part} />
      <Place {...part} />
      {isToy && <Facts {...part} />}
      {isToy && <Sounds {...part} />}
      {(isToy || isScene) && !rig && <Animation {...part} />}
      <Panel title={t(S.fact)}>
        <LocalizedField label={t(S.fact)} hideLabel help={t(S.factHelp)} multiline rows={2} maxLength={200} value={data.fact ?? {}} onChange={(fact) => change({ fact: Object.keys(fact).length > 0 ? fact : undefined })} />
      </Panel>
    </ItemPage>
  );
  return <Arrivals value={add}>{page}</Arrivals>;
}

/** In which direction somebody has just gone from another thing: -1 or 1. */
const useStep = () => (useLocation().state as { step?: number } | null)?.step;

/** The way to the next one in the list one comes from. */
function Neighbours({ id }: { id: string }) {
  const { t, n } = useLocale();
  const navigate = useNavigate();
  const lastStep = useStep();
  const workspace = useWorkspace();
  const at = shelf.ids.indexOf(id);
  if (at === -1 || shelf.ids.length < 2) return null;
  const nameOf = (other: string | undefined) => t(workspace.item('resource', other ?? '')?.data.name) || t(S.noName);
  const go = (step: number) => {
    shelf.last = shelf.ids[at + step];
    void navigate(`/library/${encodeURIComponent(shelf.last)}`, { state: { step } });
  };
  return (
    <span className="library-neighbours">
      <IconButton icon="previous" label={t(S.previous, { name: nameOf(shelf.ids[at - 1]) })} disabled={at === 0} autoFocus={lastStep === -1} onClick={() => go(-1)} />
      <span>{t(S.position, { at: n(at + 1), count: n(shelf.ids.length) })}</span>
      <IconButton icon="next" label={t(S.next, { name: nameOf(shelf.ids[at + 1]) })} disabled={at === shelf.ids.length - 1} autoFocus={lastStep === 1} onClick={() => go(1)} />
    </span>
  );
}
