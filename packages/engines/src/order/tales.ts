// Which stories there are. Their pictures and words are in files of their own, which only the stage and the worksheet need.

export interface Tale {
  id: string;
  /** All pictures, the most important ones first. A short version of the story takes the first few of them. */
  pictures: readonly number[];
}

/** From the easiest to the hardest. */
export const STORIES = [
  { id: 'apple', pictures: [0, 1, 3, 2] },
  { id: 'snowman', pictures: [0, 2, 4, 3, 1] },
  { id: 'hen', pictures: [0, 2, 4, 3, 1] },
  { id: 'flower', pictures: [0, 2, 5, 4, 1, 3] },
  { id: 'candle', pictures: [1, 3, 4, 0, 2] },
  { id: 'dressing', pictures: [0, 1, 3, 2, 4] },
  { id: 'cake', pictures: [0, 2, 4, 1, 5, 3] },
  { id: 'house', pictures: [0, 2, 5, 4, 1, 3] },
  { id: 'butterfly', pictures: [0, 2, 4, 3, 1] },
  { id: 'day', pictures: [0, 2, 5, 3, 1, 4] },
  { id: 'letter', pictures: [0, 1, 4, 3, 2] },
  { id: 'pencils', pictures: [0, 1, 3, 2, 4] },
] as const satisfies readonly Tale[];
export type StoryId = (typeof STORIES)[number]['id'];

export interface History extends Tale {
  /** The year of every picture: null for "a very long time ago", below zero for the time before our calendar. */
  years: readonly (number | null)[];
  /** Pictures whose year nobody knows exactly. */
  about?: readonly number[];
}

export const HISTORIES = [
  { id: 'travel', pictures: [0, 1, 3, 5, 2, 4], years: [null, -3500, 1522, 1825, 1903, 1969], about: [1] },
  { id: 'braille', pictures: [0, 1, 3, 5, 2, 4], years: [1809, 1812, 1819, 1824, 1829, 1854] },
  { id: 'messages', pictures: [0, 2, 4, 5, 1, 3], years: [-3300, -2570, 1455, 1840, 1876, 1971], about: [0, 1, 2] },
  { id: 'space', pictures: [0, 2, 3, 5, 1, 4], years: [1609, 1957, 1961, 1969, 2000, 2021] },
] as const satisfies readonly History[];
export type HistoryId = (typeof HISTORIES)[number]['id'];

export const STORY_IDS = STORIES.map(({ id }) => id);
export const HISTORY_IDS = HISTORIES.map(({ id }) => id);

/** The pictures of a version with this many of them, in the order of time. */
export function picturesOf(id: string, count: number): number[] {
  const tale: Tale | undefined = [...STORIES, ...HISTORIES].find((tale) => tale.id === id);
  return (tale?.pictures ?? []).slice(0, count).sort((a, b) => a - b);
}

/** Sentences to put together, for every language and level. */
export const SENTENCES_PER_LEVEL = 8;
