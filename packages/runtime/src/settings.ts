import { LANG_INFO, LANGS, zLang, type Lang, type ZeroStorage } from '@zero1/core';
import { z } from 'zod';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { zPinRecord } from './pin.ts';

const KEY = 'settings';
export const TEXT_SIZES = [1, 1.15, 1.3, 1.5] as const;

const zVolume = z.number().min(0).max(1);
const zContentUpdates = z.enum(['ask', 'automatic', 'off']).nullable();

/**
 * How this device is set up. Every field falls back on its own, so one damaged or
 * unknown value never resets the rest.
 */
export const zSettings = z.object({
  /** Somebody has chosen the language and seen the welcome. */
  welcomed: z.boolean().catch(false),
  lang: zLang.catch('en'),
  /** Language activities are played in. Null follows the interface. */
  playLang: zLang.nullable().catch(null),
  numerals: z.enum(['western', 'arabic']).catch('western'),
  /** Show Arabic vowel marks. */
  tashkeel: z.boolean().catch(true),
  muted: z.boolean().catch(false),
  effects: zVolume.catch(0.8),
  music: zVolume.catch(0.35),
  voice: zVolume.catch(1),
  voiceRate: z.number().min(0.6).max(1.2).catch(0.9),
  textSize: z.number().min(1).max(1.5).catch(1),
  highContrast: z.boolean().catch(false),
  dyslexicFont: z.boolean().catch(false),
  motion: z.enum(['system', 'full', 'reduced']).catch('system'),
  /** Game speed. 1 is normal, 0.6 is calm. */
  speed: z.number().min(0.5).max(1.25).catch(1),
  /** Place pieces with two taps instead of dragging. */
  tapMode: z.boolean().catch(false),
  /** Words below pictures inside games. */
  showWords: z.boolean().catch(false),
  /** `ask` offers new content, `automatic` installs updates by itself, `off` only looks when told to. */
  contentUpdates: zContentUpdates.catch(null),
  /** Delete play history older than this many days. Null keeps it. */
  keepHistoryDays: z.number().int().min(30).nullable().catch(null),
  pin: zPinRecord.nullable().catch(null),
});
export type Settings = z.infer<typeof zSettings>;

export interface SettingsStore extends StoreApi<Settings> {
  /** Applies at once and is saved behind it. */
  update(patch: Partial<Settings>): void;
  /** Applies what another window of the app has saved. */
  refresh(): Promise<void>;
}

/** The first of the device's languages that we speak. */
export function deviceLang(preferred: readonly string[] = navigator.languages): Lang {
  for (const tag of preferred) {
    const match = LANGS.find((lang) => tag.toLowerCase().split('-')[0] === lang);
    if (match) return match;
  }
  return 'en';
}

/** What was saved. Where that is missing or damaged, this device decides: its language and the defaults for its kind of app. */
function readSettings(saved: unknown, defaults: Partial<Settings>): Settings {
  const { lang, contentUpdates } = zSettings.parse({ lang: deviceLang(), ...defaults });
  const zSaved = zSettings.extend({ lang: zLang.catch(lang), contentUpdates: zContentUpdates.catch(contentUpdates) });
  return zSaved.parse({ ...defaults, ...(saved as Partial<Settings> | undefined) });
}

/** `source` is the same storage. When something cannot be read, it says so, and does not answer that nothing was saved. */
export async function createSettings(storage: ZeroStorage, defaults: Partial<Settings> = {}, source = storage): Promise<SettingsStore> {
  const first = readSettings(await storage.kv.get(KEY), defaults);
  const store = createStore<Settings>(() => first);
  /** On a full device a change lives only here. Then nothing that was stored before may take its place. */
  let isStored = true;
  return Object.assign(store, {
    update(patch: Partial<Settings>) {
      const settings = store.getState();
      if ((Object.keys(patch) as (keyof Settings)[]).every((key) => Object.is(patch[key], settings[key]))) return;
      store.setState(patch);
      storage.kv.set(KEY, store.getState()).then(
        () => (isStored = true),
        (error: unknown) => {
          isStored = false;
          console.error('Settings could not be saved.', error);
        },
      );
    },
    async refresh() {
      const before = store.getState();
      // Fails when nothing can be read at the moment: the code of the grown-ups must not go for that.
      // Nothing there means that the other window has erased everything.
      const now = readSettings(await source.kv.get(KEY), defaults);
      // Whoever has changed something here in the meantime is ahead of what was read.
      if (isStored && store.getState() === before && JSON.stringify(now) !== JSON.stringify(before)) store.setState(now);
    },
  });
}

export function prefersReducedMotion(settings: Pick<Settings, 'motion'>): boolean {
  if (settings.motion !== 'system') return settings.motion === 'reduced';
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Puts the settings that style sheets react to on the document. */
export function applyToDocument(settings: Settings, root: HTMLElement = document.documentElement): void {
  root.lang = settings.lang;
  root.dir = LANG_INFO[settings.lang].dir;
  root.style.setProperty('--z1-text-scale', String(settings.textSize));
  root.dataset.motion = prefersReducedMotion(settings) ? 'reduced' : 'full';
  root.dataset.contrast = settings.highContrast ? 'more' : 'normal';
  root.dataset.font = settings.dyslexicFont ? 'dyslexic' : 'standard';
}
