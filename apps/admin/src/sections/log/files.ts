import type { IconName } from '@zero1/art';
import type { StorageStats } from '@zero1/core';
import type { Phrase } from '@zero1/i18n';
import type { Tone } from '@zero1/ui';
import { L } from './strings.ts';

const SORTS: { label: Phrase; icon: IconName; tone: Tone; fits(mime: string): boolean }[] = [
  { label: L.drawings, icon: 'image', tone: 'blue', fits: (mime) => mime === 'image/svg+xml' },
  { label: L.photos, icon: 'import', tone: 'turquoise', fits: (mime) => mime.startsWith('image/') && mime !== 'image/svg+xml' },
  { label: L.animations, icon: 'motion', tone: 'purple', fits: (mime) => mime === 'application/json' },
  { label: L.sounds, icon: 'sound', tone: 'yellow', fits: (mime) => mime.startsWith('audio/') },
  { label: L.films, icon: 'video', tone: 'coral', fits: (mime) => mime.startsWith('video/') },
];

/** Types of files as people think of them, largest first. */
export function sortFiles({ byType }: StorageStats) {
  return SORTS.map((sort) => {
    const parts = Object.entries(byType).flatMap(([mime, part]) => (sort.fits(mime) ? [part] : []));
    return { ...sort, files: parts.reduce((sum, { files }) => sum + files, 0), bytes: parts.reduce((sum, { bytes }) => sum + bytes, 0) };
  })
    .filter(({ files }) => files > 0)
    .sort((a, b) => b.bytes - a.bytes);
}
