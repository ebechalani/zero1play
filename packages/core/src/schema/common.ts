import { z } from 'zod';

/** Identifiers are lower-case, URL-safe and stable for the life of an item. */
export const zId = z.string().min(1).max(96).regex(/^[a-z0-9][a-z0-9._:-]*$/i);
export const zTimestamp = z.string().min(10).max(40);
export const zVersion = z.string().regex(/^\d+\.\d+\.\d+$/);
export const zHash = z.string().regex(/^[a-f0-9]{64}$/);

/** The only media types the platform stores, downloads or imports. */
export const MIME_EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'application/json': 'json',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/webm': 'weba',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
} as const;
export type Mime = keyof typeof MIME_EXTENSIONS;
export const MIME_TYPES = Object.keys(MIME_EXTENSIONS) as Mime[];
export const zMime = z.enum(MIME_TYPES as [Mime, ...Mime[]]);

/**
 * A pointer to an immutable file. Files are addressed by the SHA-256 of their
 * bytes, so the same picture is stored and downloaded once, and an activity that
 * points at a file keeps working after the library changes.
 */
export const zFileRef = z.object({
  hash: zHash,
  mime: zMime,
  bytes: z.number().int().nonnegative(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  durationMs: z.number().nonnegative().optional(),
  name: z.string().max(200).optional(),
});
export type FileRef = z.infer<typeof zFileRef>;

export const zAgeRange = z.tuple([z.number().int().min(2).max(14), z.number().int().min(2).max(14)]);
export type AgeRange = z.infer<typeof zAgeRange>;

export const zDifficulty = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type Difficulty = z.infer<typeof zDifficulty>;

export const zPalette = z.object({
  primary: z.string().max(32),
  secondary: z.string().max(32),
  accent: z.string().max(32),
});
export type Palette = z.infer<typeof zPalette>;

export const zStatus = z.enum(['draft', 'published', 'hidden']);
export type Status = z.infer<typeof zStatus>;
