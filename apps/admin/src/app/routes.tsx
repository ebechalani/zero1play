import { type ComponentType } from 'react';
import { createHashRouter, type RouteObject } from 'react-router';
import { loadScreen } from '@zero1/ui';
import { PageFailed, PageNotLoaded } from './failures.tsx';
import { Frame, PageLoading } from './Frame.tsx';

/** A page is loaded when it is first opened. Its file exports a component called `Screen`. */
const page = (path: string, load: () => Promise<{ Screen: ComponentType }>): RouteObject => ({
  path,
  lazy: async () => ({ Component: await loadScreen(load, PageNotLoaded) }),
  errorElement: <PageFailed />,
});

// In an address `:id` is the id of an item, or `new` for one that is not saved yet.
export const createRouter = () =>
  createHashRouter([
    {
      element: <Frame />,
      errorElement: <PageFailed />,
      hydrateFallbackElement: <PageLoading />,
      children: [
        page('/', () => import('../sections/overview/Overview.tsx')),

        page('/library', () => import('../sections/library/Library.tsx')),
        page('/library/:id', () => import('../sections/library/Picture.tsx')),
        page('/activities', () => import('../sections/activities/Activities.tsx')),
        page('/activities/new/:templateId', () => import('../sections/activities/Activity.tsx')),
        page('/activities/:id', () => import('../sections/activities/Activity.tsx')),
        page('/lessons', () => import('../sections/lessons/Lessons.tsx')),
        page('/lessons/:id', () => import('../sections/lessons/Lesson.tsx')),
        page('/stories/:id', () => import('../sections/lessons/Story.tsx')),
        page('/packs', () => import('../sections/packs/Packs.tsx')),
        page('/packs/:id', () => import('../sections/packs/Pack.tsx')),
        page('/collections', () => import('../sections/collections/Collections.tsx')),
        page('/collections/:id', () => import('../sections/collections/Collection.tsx')),

        page('/worlds', () => import('../sections/worlds/Worlds.tsx')),
        page('/worlds/:id', () => import('../sections/worlds/World.tsx')),
        page('/categories', () => import('../sections/categories/Categories.tsx')),
        page('/categories/category/:id', () => import('../sections/categories/Category.tsx')),
        page('/categories/fact/:id', () => import('../sections/categories/Fact.tsx')),
        page('/themes', () => import('../sections/themes/Themes.tsx')),
        page('/themes/:id', () => import('../sections/themes/Theme.tsx')),
        page('/templates', () => import('../sections/templates/Templates.tsx')),
        page('/templates/:id', () => import('../sections/templates/Template.tsx')),
        page('/curriculum', () => import('../sections/curriculum/Curriculum.tsx')),
        page('/rewards', () => import('../sections/rewards/Rewards.tsx')),
        page('/rewards/:id', () => import('../sections/rewards/Reward.tsx')),
        page('/translations', () => import('../sections/translations/Translations.tsx')),

        page('/releases', () => import('../sections/releases/Releases.tsx')),
        page('/log', () => import('../sections/log/Log.tsx')),

        page('*', () => import('../sections/overview/Overview.tsx')),
      ],
    },
  ]);
