import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { newStory, nowIso } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { StoryCover } from '@zero1/player';
import { useApp, useChangedElsewhere } from '@zero1/runtime';
import { StoryEditor, type StoryEditorState } from '@zero1/studio';
import { Button, EmptyState } from '@zero1/ui';
import { useGo, useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useSaving } from '../../app/saving.ts';
import { useMusic } from '../../app/sound.ts';
import { FinishDialog } from '../../parts/FinishDialog.tsx';
import { ToolPage } from '../../parts/ToolPage.tsx';
import { useGameGroups } from './games.ts';
import { S } from './strings.ts';
import './activities.css';

const SHELF = paths.shelf('stories');

/** A story of this device, or a new one. Saves by itself. */
export function Screen() {
  const { storyId = '' } = useParams();
  const changed = useChangedElsewhere(storyId);
  useMusic(null);
  return <Open key={`${storyId} ${changed}`} storyId={storyId} />;
}

function Open({ storyId }: { storyId: string }) {
  const app = useApp();
  const { t } = useLocale();
  const go = useGo();
  const goBack = useGoBack(SHELF);
  const groups = useGameGroups();
  const [params] = useSearchParams();
  // Only the state at the beginning. From then on the editor knows better.
  const [story] = useState(() => app.workshop.story(storyId) ?? (params.has('new') ? newStory({ id: storyId, createdAt: nowIso() }) : null));
  const [isFinished, setIsFinished] = useState(false);

  if (!story) {
    return (
      <ToolPage title={t(S.stories)} onBack={(origin) => void goBack(origin)}>
        <EmptyState
          illustration={<Mascot who="zero" expression="thinking" />}
          title={t(S.storyGone)}
          action={<Button onClick={(event) => void go(SHELF, { origin: event, direction: 'out' })}>{t(S.title)}</Button>}
        />
      </ToolPage>
    );
  }
  const leave = async ({ flush }: StoryEditorState, to: string, origin: Element) => {
    if (await flush()) await go(to, { origin });
  };
  return (
    <main className="story-studio">
      <StoryEditor
        story={story}
        openAt={params.get('scene')}
        groups={groups}
        onSave={(next) => app.workshop.saveStory(next)}
        onBack={(origin) => void goBack(origin)}
        actions={(state) => (
          <>
            <Button
              variant="primary"
              icon="check"
              disabled={!state.ready}
              onClick={() => {
                // The teacher has looked at it. A story that was hidden on purpose stays hidden.
                if (state.story.status === 'draft') state.setStatus('published');
                setIsFinished(true);
                // The question covers the button that ends a recording.
                void state.flush();
              }}
            >
              {t(S.finish)}
            </Button>
            <Finished open={isFinished} state={state} onClose={() => setIsFinished(false)} onLeave={(to, origin) => void leave(state, to, origin)} />
          </>
        )}
        gameActions={(game, state) =>
          app.workshop.activity(game.id) && (
            <Button icon="edit" onClick={(event) => void leave(state, paths.studio(game.id, paths.storyEditor(storyId, state.sceneId)), event.currentTarget)}>
              {t(S.changeGame)}
            </Button>
          )
        }
      />
    </main>
  );
}

function Finished({ open, state, onClose, onLeave }: { open: boolean; state: StoryEditorState; onClose(): void; onLeave(to: string, origin: Element): void }) {
  const app = useApp();
  const saving = useSaving();
  const { story, flush, setStatus } = state;
  return (
    <FinishDialog
      open={open}
      onClose={onClose}
      title={S.storyReady}
      cover={<StoryCover story={story} plain />}
      ways={[
        { icon: 'play', label: S.play, onSelect: (origin) => onLeave(paths.story(story.id, paths.storyEditor(story.id)), origin) },
        { icon: 'export', label: S.export, onSelect: () => void flush().then((saved) => saved && saving.story(app.workshop.story(story.id) ?? story)) },
      ]}
      isShown={story.status === 'published'}
      onShow={(on) => setStatus(on ? 'published' : 'hidden')}
      onShelf={(origin) => onLeave(SHELF, origin)}
    />
  );
}
