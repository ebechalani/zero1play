import { useCallback } from 'react';
import { duplicateStory, newStory, nowIso, type Mission } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { StoryEditor } from '@zero1/studio';
import { LinkButton, SelectField } from '@zero1/ui';
import { NotFound } from '../../app/failures.tsx';
import { editorPath } from '../../app/nav.ts';
import { useDraft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { S as A } from '../activities/strings.ts';
import { StudioBar, StudioFrame } from '../activities/Studio.tsx';
import { S } from './strings.ts';
import { useGames } from './useGames.ts';
import '../activities/studio.css';

const BACK = '/lessons';

export function Screen() {
  const { id, isNew } = useItemId('story');
  return <StoryPage key={id} id={id} isNew={isNew} />;
}

const keepInDraft = async () => {};
const create = (id: string) => (): Mission => newStory({ id, createdAt: nowIso(), origin: 'zero1' });
const copy = (story: Mission): Mission => ({ ...duplicateStory(story), origin: 'zero1' });

function StoryPage({ id, isNew }: { id: string; isNew: boolean }) {
  const { t } = useLocale();
  const draft = useDraft('mission', id, isNew ? create(id) : undefined);
  const groups = useGames();
  const editor = useCallback(
    (story: Mission, round: number, leave: () => void) => (
      <StoryEditor
        key={round}
        story={story}
        groups={groups}
        onSave={keepInDraft}
        onBack={leave}
        actions={(state) => <StudioBar content={state.story} isComplete={state.ready} />}
        about={(now, change) => <WorldField value={now.worldId} onChange={(worldId) => change((before) => ({ ...before, worldId }))} />}
        gameActions={(game) => (
          <LinkButton variant="secondary" icon="edit" href={`#${editorPath('activity', game.id)}`}>
            {t(S.changeGame)}
          </LinkButton>
        )}
      />
    ),
    [groups, t],
  );
  if (!draft) return <NotFound back={BACK} />;
  return (
    <StudioFrame draft={draft} back={BACK} copy={copy}>
      {editor}
    </StudioFrame>
  );
}

function WorldField({ value, onChange }: { value: string | null; onChange(worldId: string | null): void }) {
  const { t } = useLocale();
  const { worlds } = useLibrary().catalog;
  return (
    <SelectField
      label={t(S.storyWorld)}
      help={t(S.storyWorldText)}
      value={value ?? ''}
      onChange={(id) => onChange(id || null)}
      options={[{ value: '', label: t(A.noWorld) }, ...worlds.map((world) => ({ value: world.id, label: t(world.name) || world.id }))]}
    />
  );
}
