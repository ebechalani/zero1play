import { useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { zWorld } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useResourcePicker } from '@zero1/studio';
import { LocalizedField, Panel, Toggle } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PictureField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { useNeeds } from '../categories/useNeeds.ts';
import { useFromTop } from '../library/shelf.ts';
import { MusicField } from '../themes/MusicField.tsx';
import { PaletteField } from '../themes/PaletteField.tsx';
import { Board } from './Board.tsx';
import { Finds, useFinds } from './Finds.tsx';
import { CLASSROOM, gamesIn, readyOnes } from './games.ts';
import { GamesHere } from './GamesHere.tsx';
import { IslandField } from './IslandField.tsx';
import { isBuiltIn } from './IslandLook.tsx';
import { MoveGames } from './MoveGames.tsx';
import { P, S } from './strings.ts';
import './worlds.css';

export function Screen() {
  const address = useItemId('world');
  return <WorldPage key={address.id} {...address} />;
}

/** The colours of a new world, until somebody chooses others. */
const FIRST_COLORS = { primary: '#2563EB', secondary: '#7DE8DA', accent: '#FBBF24' };

function WorldPage({ id, isNew }: { id: string; isNew: boolean }) {
  const { catalog } = useLibrary();
  const create = () => zWorld.parse({ id, name: {}, tagline: {}, order: 1 + Math.max(-1, ...catalog.worlds.map(({ order }) => order)), palette: FIRST_COLORS, backgroundId: null, music: null });
  const draft = useDraft('world', id, isNew ? create : undefined);
  return draft ? <WorldEditor draft={draft} /> : <NotFound back="/worlds" />;
}

function WorldEditor({ draft: whole }: { draft: Draft<'world'> }) {
  const { t, tn } = useLocale();
  const { draft, isAsked } = useNeeds(whole, t(whole.data.name).trim() !== '');
  const navigate = useNavigate();
  const { catalog } = useLibrary();
  const activities = useItems('activity');
  const { id, data, saved, status, change } = draft;
  const games = useMemo(() => gamesIn(activities, id), [activities, id]);
  const ready = useMemo(() => readyOnes(games), [games]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const { pick, picker } = useResourcePicker();
  const finds = useFinds(data, ready, (surprises) => change({ surprises }), setChosen);
  const isClassroom = id === CLASSROOM;
  const isAsleep = ready.length === 0 && !isClassroom;
  const name = t(data.name);
  useFromTop();

  const chooseBackground = async () => {
    const ids = await pick({ title: S.background, kinds: ['background'], max: 1 });
    if (ids?.[0]) change({ backgroundId: ids[0] });
  };
  const leave = () => {
    // The world is about to go, and its unsaved changes with it.
    flushSync(draft.reset);
    void navigate('/worlds');
  };
  return (
    <ItemPage
      draft={draft}
      back="/worlds"
      title={name || t(S.add)}
      className="stage-page"
      onDelete={games.length > 0 ? () => setIsLeaving(true) : undefined}
      aside={
        <Panel title={t(S.sea)}>
          <div className="on-map">
            <Toggle row label={t(S.onMap)} checked={data.enabled} onChange={(enabled) => change({ enabled })} />
            <p className="quiet">{data.enabled ? t(status !== 'published' ? S.onStatus : isAsleep ? S.noGames : S.onText) : saved?.data.enabled && ready.length > 0 ? tn(P.off, ready.length) : t(S.offText)}</p>
          </div>
        </Panel>
      }
    >
      <Panel title={t(S.inApp)} className="stage-panel">
        <Board
          world={data}
          games={ready}
          chosen={chosen}
          onChoose={setChosen}
          onMove={(find, spot) => finds.update(find, spot)}
          onHide={(spot) => void finds.hide(spot)}
          onBackground={() => void chooseBackground()}
        />
        {isClassroom ? <p className="quiet">{t(S.classroom)}</p> : <Finds world={data} games={ready} chosen={chosen} onChoose={setChosen} finds={finds} />}
      </Panel>
      <div className="stage-fields">
        <Panel title={t(S.name)}>
          <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(value) => change({ name: value })} error={isAsked && !name && t(K.missing)} />
          <LocalizedField label={t(S.tagline)} layout="stack" value={data.tagline} onChange={(tagline) => change({ tagline })} />
        </Panel>
        <Panel title={t(S.look)}>
          <PictureField label={t(S.background)} kinds={['background']} value={data.backgroundId} onChange={(backgroundId) => change({ backgroundId })} />
          <MusicField value={data.music} onChange={(music) => change({ music })} usual={isBuiltIn(id) ? { label: t(S.ownMelody), track: id } : { label: t(S.zeroMelody), track: 'home' }} />
          <PaletteField
            label={t(S.colors)}
            help={t(isClassroom ? S.colorsClassroom : S.colorsText)}
            value={data.palette}
            onChange={(palette) => change({ palette })}
            sample={name || t(S.add)}
            offers={[...catalog.worlds, ...catalog.themes].filter((offer) => offer.id !== id)}
          />
          <IslandField world={data} onChange={(image) => change({ image })} />
        </Panel>
        {!isClassroom && <GamesHere world={data} games={games} isSaved={saved !== undefined} />}
      </div>
      {picker}
      <MoveGames open={isLeaving} world={data} games={games} onClose={() => setIsLeaving(false)} onDelete={leave} />
    </ItemPage>
  );
}
