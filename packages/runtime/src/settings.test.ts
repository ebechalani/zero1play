// @vitest-environment happy-dom
import { createMemoryStorage } from '@zero1/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyToDocument, createSettings, deviceLang, prefersReducedMotion, zSettings, type Settings } from './settings.ts';
import { createWorld, noRoom } from './test-kit.ts';

const world = await createWorld();
afterEach(() => vi.restoreAllMocks());
const speaks = (...languages: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);

describe('settings', () => {
  it('suit the device at the first start', async () => {
    speaks('de-DE', 'fr-CA', 'en');
    const website = await world.computer().start();
    expect(website.settings.getState()).toMatchObject({ lang: 'fr', playLang: null, contentUpdates: 'automatic', welcomed: false, pin: null });
    const installed = await world.computer({ installed: true }).start();
    expect(installed.settings.getState().contentUpdates).toBe('ask');
  });

  it('survive a restart', async () => {
    const computer = world.computer();
    const app = await computer.start();
    const chosen: Partial<Settings> = { lang: 'ar', numerals: 'arabic', tashkeel: false, music: 0, textSize: 1.3, contentUpdates: 'off', keepHistoryDays: 90, motion: 'reduced', welcomed: true };
    app.settings.update(chosen);
    app.settings.update({ voice: 0.5 });
    const { settings } = await computer.start();
    expect(settings.getState()).toEqual({ ...app.settings.getState(), ...chosen, voice: 0.5 });
  });

  it('fall back one by one when they are damaged, to what suits this device', async () => {
    speaks('ar-LB');
    const storage = createMemoryStorage();
    const saved = { lang: 'xx', contentUpdates: 'sometimes', music: 7, voice: '1', textSize: 1.3, keepHistoryDays: 2, motion: null, pin: { salt: '?', hash: 'abc', iterations: 1 }, muted: true, old: 1 };
    await storage.kv.set('settings', saved);
    const { getState } = await createSettings(storage, { contentUpdates: 'ask' });
    const standard = zSettings.parse({});
    expect(getState()).toEqual({ ...standard, lang: 'ar', contentUpdates: 'ask', textSize: 1.3, muted: true });
  });

  it.each([null, 'a', 5, [1], { pin: { salt: 'a', hash: 'b', iterations: 10 } }])('fall back when all that was saved is %j', async (saved) => {
    speaks('en');
    const storage = createMemoryStorage();
    await storage.kv.set('settings', saved);
    expect((await createSettings(storage)).getState()).toEqual(zSettings.parse({}));
  });

  it('start fresh when the storage cannot read them', async () => {
    const computer = world.computer();
    (await computer.start()).settings.update({ music: 0 });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.gate = (call, [key]) => {
      if (call === 'kv.get' && key === 'settings') throw new Error('Unreadable');
    };
    expect((await computer.start()).settings.getState().music).toBe(0.35);
  });

  it('stay the same object until something changes, and are only saved then', async () => {
    const computer = world.computer();
    const { settings } = await computer.start();
    const before = settings.getState();
    const calls: string[] = [];
    computer.gate = (call) => void calls.push(call);
    settings.update({ music: before.music, lang: before.lang });
    settings.update({});
    expect(settings.getState()).toBe(before);
    expect(calls).toEqual([]);
    settings.update({ music: 0.1 });
    expect(settings.getState()).not.toBe(before);
    expect(calls).toEqual(['kv.set']);
  });

  it('work on a full device for as long as the app is open', async () => {
    const computer = world.computer();
    const app = await computer.start();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    computer.gate = noRoom;
    app.settings.update({ muted: true });
    expect(app.settings.getState().muted).toBe(true);
    expect(app.audio.settings.muted).toBe(true);
    await vi.waitFor(() => expect(errors).toHaveBeenCalledOnce());
  });

  it('reach the document and the loudspeakers at once', async () => {
    const app = await world.computer().start();
    app.settings.update({ lang: 'ar', textSize: 1.5, highContrast: true, dyslexicFont: true, motion: 'reduced', effects: 0.2, voiceRate: 0.7 });
    const { documentElement: root } = document;
    expect([root.lang, root.dir, root.style.getPropertyValue('--z1-text-scale')]).toEqual(['ar', 'rtl', '1.5']);
    expect({ ...root.dataset }).toMatchObject({ motion: 'reduced', contrast: 'more', font: 'dyslexic' });
    expect(app.audio.settings).toMatchObject({ effects: 0.2, voiceRate: 0.7 });
    app.settings.update({ lang: 'fr', highContrast: false, dyslexicFont: false, motion: 'full' });
    expect([root.lang, root.dir]).toEqual(['fr', 'ltr']);
    expect({ ...root.dataset }).toMatchObject({ motion: 'full', contrast: 'normal', font: 'standard' });
  });

  it('follow the system in what moves, unless somebody has decided', () => {
    const wantsLess = vi.spyOn(globalThis, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    expect(prefersReducedMotion({ motion: 'system' })).toBe(true);
    expect(prefersReducedMotion({ motion: 'full' })).toBe(false);
    wantsLess.mockReturnValue({ matches: false } as MediaQueryList);
    expect(prefersReducedMotion({ motion: 'system' })).toBe(false);
    expect(prefersReducedMotion({ motion: 'reduced' })).toBe(true);
    const root = document.createElement('div');
    applyToDocument(zSettings.parse({ motion: 'system' }), root);
    expect(root.dataset.motion).toBe('full');
  });

  it('speak the first language of the device that we know', () => {
    expect(deviceLang(['es', 'AR-lb', 'fr'])).toBe('ar');
    expect(deviceLang(['frr', 'es'])).toBe('en');
    expect(deviceLang([])).toBe('en');
  });
});
