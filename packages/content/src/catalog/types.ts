// The parts of the catalogue as they are written down; what they leave out gets its default.
import type { z } from 'zod';
import type { zAttribute, zCategory, zCollection, zCurriculumNode, zReward, zSkill, zTemplate, zTheme, zWorld } from '@zero1/core';

export type WorldSeed = z.input<typeof zWorld>;
export type CategorySeed = z.input<typeof zCategory>;
export type AttributeSeed = z.input<typeof zAttribute>;
export type SkillSeed = z.input<typeof zSkill>;
export type ThemeSeed = z.input<typeof zTheme>;
export type TemplateSeed = z.input<typeof zTemplate>;
/** A template as its file writes it down. Its place in the gallery comes from `templates.ts`. */
export type TemplateDraft = Omit<TemplateSeed, 'order'>;
export type CurriculumSeed = z.input<typeof zCurriculumNode>;
export type RewardSeed = z.input<typeof zReward>;
export type CollectionSeed = z.input<typeof zCollection>;
