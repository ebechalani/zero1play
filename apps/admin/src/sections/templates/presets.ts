// What a game is set to, compared with what is usual. A template and the page of the levels
// only keep what differs, so that everything else goes on following the usual values.
import { EMPTY_CATALOG, type Activity, type Difficulty, type DifficultyPresets, type EngineLogic, type LocalizedText, type SettingSpec } from '@zero1/core';
import { LEVELS } from '@zero1/i18n';

export type Setting = SettingSpec<any>;
export type Preset = Record<string, unknown>;
/** Every setting of a game. Only its engine knows what is in it. */
export type Settings = any;
type MainChoice = Extract<Setting, { type: 'choice' }>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Without a preset: what is usual. */
export const settingsOf = (engine: EngineLogic, difficulty: DifficultyPresets, preset: Preset = {}): Settings =>
  engine.createConfig({ resources: [], catalog: { ...EMPTY_CATALOG, difficulty }, preset });

/** The choice that makes it another game. There is nothing usual about it, and the other settings only tune the game. */
export const isMainChoice = (setting: Setting): setting is MainChoice => setting.type === 'choice' && !setting.level && !setting.advanced;
export const mainChoice = (engine: EngineLogic): MainChoice | undefined => (engine.settings as Setting[]).find(isMainChoice);
/** Which of the games of its engine it is, for example matching shadows or matching words. */
export const variantOf = (engine: EngineLogic, settings: Settings): string => mainChoice(engine)?.get(settings, 1) ?? '';

export const isOwn = (setting: Setting, now: Settings, usual: Settings, level: Difficulty) => !isMainChoice(setting) && !same(setting.get(now, level), setting.get(usual, level));
/** How many values of the three levels are not as usual. */
export const countOwn = (engine: EngineLogic, now: Settings, usual: Settings) =>
  (engine.settings as Setting[]).filter((setting) => setting.level).reduce((sum, setting) => sum + LEVELS.filter((level) => isOwn(setting, now, usual, level)).length, 0);

/** Writes down what a change touched, but nothing that is as usual. */
function noted(own: Preset, before: Preset, after: Preset, usual: Preset, always = false): Preset {
  const result = { ...own };
  for (const key of Object.keys(after)) {
    if (same(after[key], before[key])) continue;
    if (!always && same(after[key], usual[key])) delete result[key];
    else result[key] = after[key];
  }
  return result;
}

/** The preset after somebody has moved a control. One setting can take another one along: a smallest number pushes up the largest one. */
export function withSetting(preset: Preset, now: Settings, usual: Settings, setting: Setting, value: unknown, level: Difficulty): Preset {
  const after = setting.set(now, value as never, level);
  if (!setting.level) return noted(preset, now, after, usual, isMainChoice(setting));
  const { levels, ...shared } = preset;
  const all = { ...(levels as Record<string, Preset>) };
  all[level] = noted(all[level] ?? {}, now.levels[level], after.levels[level], usual.levels[level]);
  const left = Object.fromEntries(Object.entries(all).filter(([, own]) => Object.keys(own).length > 0));
  return Object.keys(left).length > 0 ? { ...shared, levels: left } : shared;
}

/** The levels of all games, after those of some games were changed. A game without any value is left out. */
export const withLevels = (all: DifficultyPresets = {}, mine: DifficultyPresets = {}): DifficultyPresets =>
  Object.fromEntries(Object.entries({ ...all, ...mine }).filter(([, levels]) => Object.keys(levels).length > 0));

/** The variants of a game that have this setting, or null when all of them do. */
export function variantsWith(engine: EngineLogic, setting: Setting, settings: Settings): LocalizedText[] | null {
  const main = mainChoice(engine);
  if (!main || !setting.visible) return null;
  const some = main.options.filter(({ value }) => setting.visible!(main.set(settings, value, 1)));
  return some.length < main.options.length ? some.map(({ label }) => label) : null;
}

/** A game of the library with other settings. Its pictures, its place and, for the page of the levels, its variant stay. */
export function withSettings(activity: Activity, engine: EngineLogic, settings: Settings, onlyLevels: boolean): Activity {
  const config = (engine.settings as Setting[])
    .filter((setting) => setting.level || !onlyLevels)
    .flatMap((setting) => (setting.level ? LEVELS : LEVELS.slice(0, 1)).map((level) => ({ setting, level })))
    .reduce((made, { setting, level }) => setting.set(made, setting.get(settings, level) as never, level), engine.schema.parse(activity.config));
  return { ...activity, config, rules: { ...activity.rules, rounds: null }, snapshots: [] };
}
