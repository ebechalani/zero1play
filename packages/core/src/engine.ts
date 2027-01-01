import type { z } from 'zod';
import type { Lang, LocalizedText, Numerals } from './lang.ts';
import type { Catalog, Difficulty, EngineId, Resource, ResourceKind, Rules } from './schema/index.ts';
import type { Rng } from './util/rng.ts';

/**
 * The game engine contract, without any user interface.
 *
 * One engine, unlimited content: an engine never knows what an apple is. It
 * receives a configuration (data), asks for resources by id, and plans rounds.
 * The React part of an engine lives in `@zero1/engine-sdk` (`EngineView`), so
 * this half also runs on the server, in the admin portal and in tests.
 */
export interface EngineLogic<Config = any, Round = any> {
  id: EngineId;
  /** Raise the major version when old configurations need `migrate`. */
  version: string;
  name: LocalizedText;
  /** One sentence for teachers. */
  description: LocalizedText;
  /** Validates and completes a configuration. Unknown keys are dropped, missing ones get defaults. */
  schema: z.ZodType<Config>;

  /** A playable configuration made from the chosen resources. `preset` comes from the template. */
  createConfig(input: CreateInput): Config;
  /**
   * Default spoken instruction for children, in all three languages. It may change with the level, when the task
   * does, and with the round, when the rounds of a game ask for different things. Without a round, such as on a
   * worksheet, it says what fits all of them.
   */
  instructions(config: Config, difficulty: Difficulty, round?: Round): LocalizedText;
  /** Every resource the configuration mentions. Drives snapshots, downloads and exports. */
  resourceIds(config: Config): string[];

  /** Where the teacher drops pictures. Shown in the studio's content panel. */
  slots: SlotSpec<Config>[];
  /** Options shown in the studio's settings panel. */
  settings: SettingSpec<Config>[];

  /** Problems that would make the game unplayable or confusing. An empty list means ready. */
  validate(config: Config, ctx: PlanContext): ConfigIssue[];
  /** Builds the rounds. Pure: the same config, context and seed always give the same rounds. */
  plan(config: Config, ctx: PlanContext): Round[];

  /** Ideas for Zero1 Magic: which activities can these pictures become, and what is missing? */
  suggest(input: SuggestInput): SuggestResult;
  /**
   * Swaps pictures that are only decoration (things to count, items of a pattern)
   * for those of a theme. Returns null when the pictures are what is being learned.
   */
  retheme?(config: Config, objectIds: string[]): Config | null;
  /** False for games that make no sense on paper, such as catching balloons. Without it, everything can be printed. */
  printable?(config: Config): boolean;
  /** What the light bulb does. Without it: `answer`. */
  help?(config: Config): Help;
  /** Does another level change anything? Not in free play: a piano is always the same piano. Without it, it does. */
  levelled?(config: Config): boolean;
  /** Upgrades a configuration saved by an older version of the engine. */
  migrate?(config: unknown, fromVersion: string): unknown;
}

/**
 * `answer`: two hints, and then the solution is shown. `tips`: one good idea after the other, as often as
 * somebody asks, for a match that has no solution. `none`: there is nothing to help with, such as in a drawing.
 */
export type Help = 'answer' | 'tips' | 'none';

export interface CreateInput {
  resources: Resource[];
  catalog: Catalog;
  preset?: Record<string, unknown>;
}

export interface PlanContext {
  lang: Lang;
  numerals: Numerals;
  difficulty: Difficulty;
  rules: Rules;
  rng: Rng;
  catalog: Catalog;
  /** Undefined when the resource is not available. Engines must cope by leaving it out. */
  resource(id: string): Resource | undefined;
}

export interface SlotSpec<Config> {
  id: string;
  label: LocalizedText;
  help: LocalizedText;
  kinds: ResourceKind[];
  min: number;
  max: number;
  /** For games whose settings decide about pictures: how many they need now, or `null` when they use none at all. */
  needs?(config: Config): number | null;
  get(config: Config): string[];
  /** `resource` finds a picture, for engines that want to know where a new one belongs. */
  set(config: Config, ids: string[], resource: (id: string) => Resource | undefined): Config;
}

/** The places for pictures that a game really has with its settings, each with the number of pictures it needs. */
export function slotsIn<Config>({ slots }: { slots: readonly SlotSpec<Config>[] }, config: Config): SlotSpec<Config>[] {
  return slots.flatMap((slot) => {
    const min = slot.needs ? slot.needs(config) : slot.min;
    return min === null ? [] : [{ ...slot, min }];
  });
}

/** `level` settings are stored per difficulty; the others are shared by all levels. */
export type SettingSpec<Config> = {
  id: string;
  label: LocalizedText;
  help?: LocalizedText;
  level?: boolean;
  /** Tucked away under "More options". */
  advanced?: boolean;
  visible?(config: Config): boolean;
} & (
  | { type: 'toggle'; get(config: Config, level: Difficulty): boolean; set(config: Config, value: boolean, level: Difficulty): Config }
  | {
      type: 'number';
      min: number;
      max: number;
      step?: number;
      get(config: Config, level: Difficulty): number;
      set(config: Config, value: number, level: Difficulty): Config;
    }
  | {
      type: 'choice';
      options: { value: string; label: LocalizedText }[];
      get(config: Config, level: Difficulty): string;
      set(config: Config, value: string, level: Difficulty): Config;
    }
  | {
      /** Several choices at once, for example which pattern types to use. */
      type: 'multi';
      options: { value: string; label: LocalizedText }[];
      get(config: Config, level: Difficulty): string[];
      set(config: Config, value: string[], level: Difficulty): Config;
    }
  | {
      /** Short texts that somebody writes, one in each line, such as questions with their answers. */
      type: 'lines';
      /** Stands in the empty field and shows how a line looks. */
      example?: LocalizedText;
      /** The most lines, and the most letters in each of them. */
      lines: number;
      letters: number;
      get(config: Config, level: Difficulty): string[];
      set(config: Config, value: string[], level: Difficulty): Config;
    }
);

export interface ConfigIssue {
  /** `error` blocks saving as ready to play; `warning` only informs. */
  level: 'error' | 'warning';
  message: LocalizedText;
  slotId?: string;
  resourceId?: string;
}

export interface SuggestInput {
  resources: Resource[];
  catalog: Catalog;
  lang: Lang;
}

export interface Idea {
  /** Unique within one suggestion run, for example `sorting:habitat`. */
  id: string;
  templateId: string;
  engineId: EngineId;
  title: LocalizedText;
  /** Why this works with the chosen pictures, in a few words. */
  reason: LocalizedText;
  config: Record<string, unknown>;
  /** Higher is a better fit. 0 to 1. */
  score: number;
}

export interface MissingInfo {
  resourceId: string;
  /** What to fill in. */
  field: { kind: 'name'; lang: Lang } | { kind: 'attribute'; attributeId: string };
  /** The activity that becomes possible, for example "Sort by habitat". */
  unlocks: LocalizedText;
}

export interface SuggestResult {
  ideas: Idea[];
  missing: MissingInfo[];
}

/** Level settings: the value for this difficulty, or the nearest easier one. */
export function forLevel<T>(levels: Partial<Record<Difficulty, T>>, difficulty: Difficulty): T {
  const value = levels[difficulty] ?? levels[2] ?? levels[1] ?? levels[3];
  if (value === undefined) throw new Error('No level settings');
  return value;
}
