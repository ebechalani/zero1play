import { useId, useState } from 'react';
import { Icon } from '@zero1/art';
import { applyTheme, type Theme } from '@zero1/core';
import { CharacterView, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityPicker, useResourcePicker, useStudio } from '@zero1/studio';
import { Button, Field, LocalizedField, Panel, Toggle } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PictureField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { changeOf } from '../categories/changes.ts';
import { useChanges } from '../categories/useChanges.ts';
import { useNeeds } from '../categories/useNeeds.ts';
import { useFromTop } from '../library/shelf.ts';
import { MusicField } from './MusicField.tsx';
import { PaletteField } from './PaletteField.tsx';
import { P, PATTERNS, S } from './strings.ts';
import { CardBack } from './ThemeLook.tsx';
import { ThingsField } from './ThingsField.tsx';
import { TryTheme } from './TryTheme.tsx';

export function Screen() {
  const address = useItemId('theme');
  return <ThemePage key={address.id} {...address} />;
}

/** The look of a new theme, until somebody chooses another one. */
const FIRST_LOOK = { palette: { primary: '#2563EB', secondary: '#7DE8DA', accent: '#FBBF24' }, pattern: 'rings' as const };

function ThemePage({ id, isNew }: { id: string; isNew: boolean }) {
  const draft = useDraft('theme', id, isNew ? (): Theme => ({ id, name: {}, ...FIRST_LOOK, backgroundId: '', characterId: null, objectIds: [], music: null, enabled: true }) : undefined);
  return draft ? <ThemeEditor draft={draft} /> : <NotFound back="/themes" />;
}

function ThemeEditor({ draft: whole }: { draft: Draft<'theme'> }) {
  const { t } = useLocale();
  const { draft, isAsked } = useNeeds(whole, t(whole.data.name).trim() !== '' && whole.data.backgroundId !== '');
  const { catalog } = useLibrary();
  const { id, data, saved, isDirty, change } = draft;
  const { pick, picker } = useResourcePicker();
  const name = t(data.name);
  useFromTop();
  const choosePlace = async () => {
    const ids = await pick({ title: S.background, kinds: ['background'], max: 1 });
    if (ids?.[0]) change({ backgroundId: ids[0] });
  };
  return (
    <ItemPage
      draft={draft}
      back="/themes"
      title={name || t(S.add)}
      className="stage-page"
      aside={
        <Panel title={t(S.games)}>
          <div className="theme-use">
            <Toggle row label={t(S.offered)} help={t(S.offeredHelp)} checked={data.enabled} onChange={(enabled) => change({ enabled })} />
            {saved && !isDirty ? <PutOn theme={saved.data} /> : <p className="quiet">{t(S.putOnSave)}</p>}
          </div>
        </Panel>
      }
    >
      <Panel title={t(S.preview)} description={t(S.previewText)} className="stage-panel">
        <TryTheme theme={data} onPlace={() => void choosePlace()} />
        <div className="stage-side">
          <div data-needed={!data.backgroundId || undefined}>
            <PictureField label={t(S.background)} kinds={['background']} required value={data.backgroundId || null} onChange={(backgroundId) => change({ backgroundId: backgroundId ?? '' })} help={isAsked && !data.backgroundId && <strong className="needed">{t(K.missing)}</strong>} />
          </div>
          <CharacterField value={data.characterId} onChange={(characterId) => change({ characterId })} />
          <PatternField theme={data} onChange={(pattern) => change({ pattern })} />
          <MusicField value={data.music} onChange={(music) => change({ music })} usual={{ label: t(S.worldMusic), track: null }} silence />
        </div>
      </Panel>
      <div className="stage-fields">
        <Panel title={t(S.name)}>
          <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(value) => change({ name: value })} error={isAsked && !name && t(K.missing)} />
          <PaletteField label={t(S.colors)} help={t(S.colorsText)} value={data.palette} onChange={(palette) => change({ palette })} sample={name || t(S.add)} offers={[...catalog.themes, ...catalog.worlds].filter((offer) => offer.id !== id)} />
        </Panel>
        <Panel title={t(S.objects)} description={t(S.objectsText)}>
          <ThingsField value={data.objectIds} onChange={(objectIds) => change({ objectIds })} />
        </Panel>
      </div>
      {picker}
    </ItemPage>
  );
}

const MASCOTS = ['zero', 'one'];
/** Who stands beside the game. */
function CharacterField({ value, onChange }: { value: string | null; onChange(id: string | null): void }) {
  const { t } = useLocale();
  const library = useLibrary();
  const { pick, picker } = useResourcePicker();
  const own = value && !MASCOTS.includes(value) ? [value] : [];
  const choose = async () => {
    const ids = await pick({ title: S.character, kinds: ['character'], max: 1, selected: value ? [value] : [] });
    if (ids?.[0]) onChange(ids[0]);
  };
  return (
    <Field group label={t(S.character)}>
      <div className="cast">
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)}>
          <span>
            <CharacterView id="zero" still />
            <CharacterView id="one" still />
          </span>
          {t(S.companion)}
        </button>
        {[...MASCOTS, ...own].map((id) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
            <span>
              <CharacterView id={id} still />
            </span>
            {t(library.resource(id)?.name) || (id === 'zero' ? 'Zero' : 'One')}
          </button>
        ))}
        <button type="button" onClick={() => void choose()}>
          <span>
            <Icon name="character" />
          </span>
          {t(S.otherCharacter)}
        </button>
      </div>
      {picker}
    </Field>
  );
}

const PATTERN_IDS = Object.keys(PATTERNS) as Theme['pattern'][];
/** The backs of the cards, in the colour of the theme. */
function PatternField({ theme, onChange }: { theme: Theme; onChange(pattern: Theme['pattern']): void }) {
  const { t } = useLocale();
  const name = useId();
  return (
    <Field group label={t(S.cards)}>
      <div className="patterns">
        {PATTERN_IDS.map((pattern) => (
          <label key={pattern} title={t(PATTERNS[pattern])}>
            <input type="radio" name={name} aria-label={t(PATTERNS[pattern])} checked={theme.pattern === pattern} onChange={() => onChange(pattern)} />
            <CardBack theme={{ palette: theme.palette, pattern }} size={56} />
          </label>
        ))}
      </div>
    </Field>
  );
}

/** Gives this look to games of the library, at once. */
function PutOn({ theme }: { theme: Theme }) {
  const { t, tn } = useLocale();
  const { engines } = useStudio();
  const activities = useItems('activity');
  const { run, isBusy } = useChanges();
  const [isOpen, setIsOpen] = useState(false);
  const others = activities.filter(({ data }) => data.scene.themeId !== theme.id).map(({ data }) => data);
  const put = async (ids: string[]) => {
    setIsOpen(false);
    await run({ change: ids.map((id) => changeOf({ kind: 'activity', id }, (data) => applyTheme(data, theme, engines))) }, tn(P.changed, ids.length));
  };
  return (
    <>
      <Button icon="magic" loading={isBusy} onClick={() => setIsOpen(true)}>
        {t(S.putOn)}
      </Button>
      <ActivityPicker open={isOpen} onClose={() => setIsOpen(false)} onPick={(ids) => void put(ids)} groups={[{ id: 'all', label: t(S.games), activities: others }]} />
    </>
  );
}
