// What a picture of the album is called, how it becomes a file, and where the next one can be painted.
import { useMemo } from 'react';
import { localDay, stripTashkeel, type Activity, type AlbumPicture, type LocalizedText } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useActiveProfile, useApp, usePlayLang, useWorkshop } from '@zero1/runtime';
import { useLibraryContent } from '../../../parts/activities.ts';
import { K } from './strings.ts';

/** The name of its game. Own games can be deleted, and packs removed: then it is simply "My picture". */
export function useNameOf(): (picture: AlbumPicture) => LocalizedText {
  const library = useLibraryContent();
  const own = useWorkshop((state) => state.activities);
  const { revision } = library;
  return useMemo(
    () => ({ activityId }) => (own.find(({ id }) => id === activityId) ?? library.activity(activityId))?.title ?? K.mine,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the revision stands for the content
    [library, revision, own],
  );
}

/** The same frame at every visit: a colour that comes from the picture itself. */
export const toneOf = ({ hash }: AlbumPicture) => Number.parseInt(hash.slice(0, 6), 16);

/** Games in which somebody paints, the simplest first. */
const isPainting = ({ engine, config, status }: Activity) =>
  status === 'published' && (engine.id === 'paint' || (engine.id === 'grid-paint' && (config as { mode?: string }).mode === 'free'));

/** A game that fills the album, for the age of the child. */
export function usePaintingGame(): Activity | undefined {
  const { library } = useApp();
  const lang = usePlayLang();
  const age = useActiveProfile()?.age ?? null;
  const games = library.activities().filter((activity) => isPainting(activity) && activity.languages.includes(lang));
  const inOrder = games.sort((a, b) => Number(a.engine.id !== 'paint') - Number(b.engine.id !== 'paint') || a.ageRange[0] - b.ageRange[0] || a.order - b.order);
  return inOrder.find(({ ageRange: [from, to] }) => age === null || (from <= age && age <= to)) ?? inOrder[0];
}

/** Without signs that a file name cannot hold, and without vowel marks, which some systems spoil. */
export const useFileName = () => {
  const { t } = useLocale();
  return (name: LocalizedText, { at }: AlbumPicture) => `${stripTashkeel(t(name)).replace(/[\\/:*?"<>|]+/g, ' ').trim()} ${localDay(new Date(at))}.png`;
};

/** Drawings have no pixels of their own. This is enough for a sharp print on A4. */
const LONG_SIDE = 2400;

/** The picture as a file that every program can open. */
export async function asPng(url: string, { mime, width, height }: AlbumPicture): Promise<Uint8Array<ArrayBuffer>> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const scale = mime === 'image/svg+xml' ? LONG_SIDE / Math.max(width, height) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const file = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png'));
  return new Uint8Array(await file.arrayBuffer());
}
