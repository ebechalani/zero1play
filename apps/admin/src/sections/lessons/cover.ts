// Pictures of the library that stand on a lesson or on a box.
import { PICTURE_KINDS, type FileRef, type Library, type ResourceKind } from '@zero1/core';

export const COVER_KINDS: readonly ResourceKind[] = [...PICTURE_KINDS, 'background'];

/** A lesson carries the file itself. This is the picture in the library that it came from. */
export const coverIdOf = (library: Library, cover: FileRef | null) => (cover && library.resources().find(({ image }) => image?.hash === cover.hash)?.id) ?? null;
