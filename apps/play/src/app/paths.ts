import { newId } from '@zero1/core';

const part = encodeURIComponent;
/** `from` is where the child came from, and goes back to. */
const withFrom = (path: string, from?: string) => (from && from !== '/' ? `${path}?from=${part(from)}` : path);

/** Every address inside the app. */
export const paths = {
  home: '/',
  /** Who is playing? */
  players: '/players',
  worlds: '/worlds',
  world: (worldId: string) => `/worlds/${part(worldId)}`,
  /** Choose an activity from a list instead of the map. */
  browse: '/browse',
  play: (activityId: string, from?: string) => withFrom(`/play/${part(activityId)}`, from),
  lesson: (lessonId: string, from?: string) => withFrom(`/lesson/${part(lessonId)}`, from),
  story: (missionId: string, from?: string) => withFrom(`/story/${part(missionId)}`, from),

  create: '/create',
  magic: '/create/magic',
  /** The studio for a new activity, made from a template. */
  studioNew: (templateId: string) => `/create/new/${part(templateId)}`,
  studio: (activityId: string, from?: string) => withFrom(`/create/edit/${part(activityId)}`, from),
  activities: '/activities',
  /** One of the shelves of My activities. */
  shelf: (shelf: 'games' | 'lessons' | 'stories') => `/activities?show=${shelf}`,
  lessonEditor: (lessonId: string) => `/activities/lesson/${part(lessonId)}`,
  /** `sceneId` is the scene that is open at first. */
  storyEditor: (storyId: string, sceneId?: string | null) => `/activities/story/${part(storyId)}${sceneId ? `?scene=${part(sceneId)}` : ''}`,
  // Something new has its address from the beginning, and is kept from its first change on.
  newLesson: () => `/activities/lesson/${newId('lesson')}?new=1`,
  newStory: () => `/activities/story/${newId('story')}?new=1`,
  present: (activityId: string, from?: string) => withFrom(`/present/activity/${part(activityId)}`, from),
  presentLesson: (lessonId: string, from?: string) => withFrom(`/present/lesson/${part(lessonId)}`, from),
  worksheet: (activityId: string, from?: string) => withFrom(`/print/${part(activityId)}`, from),

  packs: '/packs',
  pack: (packId: string) => `/packs/${part(packId)}`,

  me: '/me',
  avatar: '/me/avatar',
  trophies: '/me/trophies',
  /** The album. With an id it shows this picture. */
  pictures: (pictureId?: string) => `/me/pictures${pictureId ? `?look=${part(pictureId)}` : ''}`,
  progress: '/me/progress',
  /** The certificate of a world. */
  certificate: (worldId: string, from?: string) => withFrom(`/me/certificate/${part(worldId)}`, from),

  /** Settings, players, content and storage. */
  grownUps: '/grown-ups',
} as const;

/** Screens where nobody is in the middle of something, so a short message may appear. */
export const isCalm = (pathname: string) => !/^\/(play|lesson|story|present|print|create\/.+|activities\/.+)/.test(pathname);
/** Where a card with news covers nothing that a child needs. On the map it would lie on an island. */
export const hasRoomForNews = (pathname: string) => isCalm(pathname) && !/^\/(worlds|me)\b/.test(pathname);
