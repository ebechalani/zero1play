import { useMemo } from 'react';
import { duplicateStory, newStory, nowIso } from '@zero1/core';
import { StoryCover } from '@zero1/player';
import { useApp } from '@zero1/runtime';
import { paths } from '../../app/paths.ts';
import { useLibraryContent } from '../../parts/activities.ts';
import { useBeginnings } from './Beginnings.tsx';
import { S } from './strings.ts';

/** A new story: an empty page, or a copy of one of ours. */
export function useNewStory() {
  const app = useApp();
  const library = useLibraryContent();
  const blank = useMemo(() => newStory({ createdAt: nowIso() }), []);
  return useBeginnings({
    icon: 'character',
    title: S.beginStory,
    text: S.beginStoryText,
    blank: { cover: <StoryCover story={blank} plain />, path: paths.newStory },
    ours: library
      .missions()
      .filter((story) => story.status === 'published')
      .map((story) => ({
        id: story.id,
        title: story.title,
        cover: <StoryCover story={story} plain />,
        copy: async () => paths.storyEditor((await app.workshop.saveStory(duplicateStory(story))).id),
      })),
  });
}
