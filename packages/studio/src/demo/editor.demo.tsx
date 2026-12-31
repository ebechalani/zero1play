import { useMemo, useState } from 'react';
import { createActivity, type Activity, type EngineRegistry } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { Button } from '@zero1/ui';
import { ActivityEditor } from '../editor/ActivityEditor.tsx';
import { contentLibrary } from './content.ts';
import { StudioDemo } from './world.tsx';

const engines: EngineRegistry = ENGINES;

function Editor({ template: templateId, pictures }: { template: string; pictures: string[] }) {
  const library = useMemo(contentLibrary, []);
  const [activity] = useState<Activity>(() => {
    const template = library.catalog.templates.find(({ id }) => id === templateId)!;
    const resources = pictures.map((id) => library.resource(id)!);
    return createActivity({ engine: engines[template.engineId], template, resources, catalog: library.catalog, lang: 'en', now: '2026-01-01T00:00:00.000Z', id: 'demo' });
  });
  return (
    <StudioDemo library={library}>
      <div style={{ height: '100dvh' }}>
        <ActivityEditor
          activity={activity}
          onSave={async (saved) => console.info('saved', saved.title.en, JSON.stringify(saved.config).slice(0, 200))}
          onBack={() => console.info('back')}
          onAnother={(another) => console.info('another', another.templateId)}
          actions={({ ready }) => (
            <Button variant="primary" icon="check" disabled={!ready}>
              Finish
            </Button>
          )}
        />
      </div>
    </StudioDemo>
  );
}

export const Memory = () => <Editor template="memory-pictures" pictures={['bg-farm', 'cow', 'horse', 'sheep', 'duck', 'hen', 'goat']} />;
export const Counting = () => <Editor template="count-objects" pictures={['bg-kingdom', 'apple', 'star', 'fish']} />;
export const Sorting = () => <Editor template="sort-baskets" pictures={['bg-forest', 'tomato', 'banana', 'strawberry', 'lemon', 'apple', 'corn']} />;
export const Robot = () => <Editor template="robot-maze" pictures={['bg-factory']} />;
export const Empty = () => <Editor template="memory-pictures" pictures={[]} />;
/** Without any place for pictures, and with a field for questions instead of it. */
export const Sums = () => <Editor template="rocket-sums" pictures={[]} />;
export const Questions = () => <Editor template="my-own-questions" pictures={[]} />;
