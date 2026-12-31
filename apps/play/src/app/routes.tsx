import type { ComponentType } from 'react';
import { createHashRouter, type RouteObject } from 'react-router';
import { loadScreen } from '@zero1/ui';
import { BootRing } from './BootRing.tsx';
import { ScreenFailed, ScreenNotLoaded } from './failures.tsx';
import { Frame } from './Frame.tsx';
import { TeacherGate } from './TeacherGate.tsx';

/** A screen is loaded when it is first opened. Its file exports a component called `Screen`. */
const screen = (path: string, load: () => Promise<{ Screen: ComponentType }>): RouteObject => ({
  path,
  lazy: async () => ({ Component: await loadScreen(load, ScreenNotLoaded) }),
  errorElement: <ScreenFailed />,
});

/** The same, behind the teacher's code when there is one. */
const teacherScreen = (path: string, load: () => Promise<{ Screen: ComponentType }>): RouteObject => ({
  path,
  lazy: async () => {
    const Screen = await loadScreen(load, ScreenNotLoaded);
    return {
      Component: () => (
        <TeacherGate>
          <Screen />
        </TeacherGate>
      ),
    };
  },
  errorElement: <ScreenFailed />,
});

// Addresses live behind a #, so the same files work on any website, from a folder,
// and inside the desktop and tablet apps.
export const createRouter = () =>
  createHashRouter([
    {
      element: <Frame />,
      errorElement: <ScreenFailed />,
      hydrateFallbackElement: <BootRing />,
      children: [
        screen('/', () => import('../screens/home/Home.tsx')),
        screen('/players', () => import('../screens/players/Players.tsx')),
        screen('/worlds', () => import('../screens/worlds/WorldMap.tsx')),
        screen('/worlds/:worldId', () => import('../screens/worlds/World.tsx')),
        screen('/browse', () => import('../screens/worlds/Browse.tsx')),

        screen('/play/:activityId', () => import('../screens/play/Play.tsx')),
        screen('/lesson/:lessonId', () => import('../screens/play/Lesson.tsx')),
        screen('/story/:missionId', () => import('../screens/play/Story.tsx')),

        teacherScreen('/create', () => import('../screens/create/Create.tsx')),
        teacherScreen('/create/magic', () => import('../screens/create/Magic.tsx')),
        teacherScreen('/create/new/:templateId', () => import('../screens/create/Studio.tsx')),
        teacherScreen('/create/edit/:activityId', () => import('../screens/create/Studio.tsx')),
        teacherScreen('/activities', () => import('../screens/activities/MyActivities.tsx')),
        teacherScreen('/activities/lesson/:lessonId', () => import('../screens/activities/LessonEditor.tsx')),
        teacherScreen('/activities/story/:storyId', () => import('../screens/activities/StoryEditor.tsx')),
        teacherScreen('/print/:activityId', () => import('../screens/activities/Print.tsx')),
        teacherScreen('/present/activity/:activityId', () => import('../screens/present/Present.tsx')),
        teacherScreen('/present/lesson/:lessonId', () => import('../screens/present/Present.tsx')),

        screen('/packs', () => import('../screens/packs/Packs.tsx')),
        screen('/packs/:packId', () => import('../screens/packs/Pack.tsx')),

        screen('/me', () => import('../screens/me/MyWorld.tsx')),
        screen('/me/avatar', () => import('../screens/me/Avatar.tsx')),
        screen('/me/trophies', () => import('../screens/me/Trophies.tsx')),
        screen('/me/pictures', () => import('../screens/me/Pictures.tsx')),
        screen('/me/progress', () => import('../screens/me/Progress.tsx')),
        screen('/me/certificate/:certificateId', () => import('../screens/me/Certificate.tsx')),

        teacherScreen('/grown-ups', () => import('../screens/grown-ups/GrownUps.tsx')),
        screen('*', () => import('../screens/home/Home.tsx')),
      ],
    },
  ]);
