import { z } from 'zod';
import { LANGS, zLang, zLocalizedText } from '../lang.ts';
import { zAgeRange, zDifficulty, zFileRef, zId, zStatus, zTimestamp } from './common.ts';

export const RESOURCE_KINDS = [
  'object',
  'animal',
  'character',
  'background',
  'shape',
  'number',
  'letter',
  'flag',
  'symbol',
  'sound',
  'video',
] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

/** Kinds that show up as a picture inside a game. */
export const PICTURE_KINDS: ResourceKind[] = ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'];

export const EXPRESSIONS = [
  'idle',
  'thinking',
  'happy',
  'celebrating',
  'encouraging',
  'surprised',
  'waving',
  'explaining',
  'walking',
  'hint',
] as const;
export type Expression = (typeof EXPRESSIONS)[number];

const zPerLang = <T extends z.ZodType>(value: T) =>
  z.object({ en: value.optional(), fr: value.optional(), ar: value.optional() });

/** Extra facts for backgrounds, so scenes know where characters can stand. */
export const zBackdrop = z.object({
  /** Fraction of the height, from the top, where feet touch the ground. */
  ground: z.number().min(0.4).max(1).default(0.88),
  /** Dark scenes get light text and controls. */
  dark: z.boolean().default(false),
  /** Colour shown behind the picture while it loads or beyond its edges. */
  sky: z.string().max(32).default('#E0F2FE'),
});
export type Backdrop = z.infer<typeof zBackdrop>;

/**
 * One item of the central library. A single apple serves counting, memory,
 * matching, sorting and listening games: engines read what they need from here
 * and never contain content of their own.
 */
export const zResource = z.object({
  id: zId,
  version: z.number().int().min(1),
  kind: z.enum(RESOURCE_KINDS),
  /** Arabic names are stored fully vowelled; the app strips diacritics when asked. */
  name: zLocalizedText,
  plural: zLocalizedText.optional(),
  category: zId,
  subcategory: zId.nullish(),
  tags: z.array(z.string().max(48)).max(40).default([]),
  /** Facts used by sorting and by Zero1 Magic: `{ color: 'red', habitat: 'farm' }`. Keys come from the catalogue. */
  attributes: z.record(z.string().max(48), z.string().max(64)).default({}),
  ageRange: zAgeRange.default([3, 12]),
  worlds: z.array(zId).max(20).default([]),
  difficulty: zDifficulty.default(1),
  /** Still picture. Required for every picture kind before it can be published. */
  image: zFileRef.nullish(),
  /** Optional Lottie JSON played instead of the still picture when motion is allowed. */
  animation: zFileRef.nullish(),
  /** Characters only: one picture per expression. Missing ones fall back to `image`. */
  expressions: z.partialRecord(z.enum(EXPRESSIONS), zFileRef).optional(),
  /** Characters only: a built-in animated puppet that replaces the pictures. */
  rig: z.enum(['zero', 'one']).nullish(),
  backdrop: zBackdrop.nullish(),
  /** Recorded pronunciation per language. The device voice is used when missing. */
  audio: zPerLang(zFileRef).default({}),
  /** Sounds the thing makes, such as an engine or a cat. */
  sounds: z.array(zFileRef).max(8).default([]),
  video: zFileRef.nullish(),
  related: z.array(zId).max(40).default([]),
  alt: zLocalizedText.optional(),
  /** One short, true and surprising sentence for curious children. */
  fact: zLocalizedText.optional(),
  rights: z
    .object({
      owner: z.string().max(200).default('Zero1 Education'),
      license: z.string().max(200).default('Zero1 Education, all rights reserved'),
      source: z.string().max(500).optional(),
      /** May the file travel inside an exported .zero1 activity? */
      embeddable: z.boolean().default(true),
    })
    .default({ owner: 'Zero1 Education', license: 'Zero1 Education, all rights reserved', embeddable: true }),
  status: zStatus.default('published'),
  createdAt: zTimestamp,
  updatedAt: zTimestamp,
});
export type Resource = z.infer<typeof zResource>;

/** Every file a resource points at. Used for downloads, exports and clean-up. */
export function resourceFiles(resource: Resource) {
  const files = [resource.image, resource.animation, resource.video, ...resource.sounds];
  for (const lang of LANGS) files.push(resource.audio[lang]);
  if (resource.expressions) files.push(...Object.values(resource.expressions));
  return files.filter((file): file is NonNullable<typeof file> => Boolean(file));
}

export const zResourceLang = zLang;
