// @vitest-environment happy-dom
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { zCatalog } from '@zero1/core';
import { defineStrings, useLocale } from '@zero1/i18n';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { Zero1App } from './app.ts';
import { createSignal } from './platform/index.ts';
import { AppProvider, useActiveProfile, useApp, useContent, useNotes, usePlayLang, useProfiles, useProgress, useSettings, useSignal, useWorkshop } from './react.tsx';
import { AVATAR, CATALOG, createWorld, farm, game, halfway, result } from './test-kit.ts';

const world = await createWorld();
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const inside = (app: Zero1App) => ({ children }: { children: ReactNode }) => <AppProvider app={app}>{children}</AppProvider>;

/** Uses a hook and counts how often it made somebody render again. */
function watch<T>(app: Zero1App, hook: () => T) {
  let renders = 0;
  const { result: current } = renderHook(() => {
    renders += 1;
    return hook();
  }, { wrapper: inside(app) });
  return { now: () => current.current, renders: () => renders };
}
async function withMaya() {
  const app = await world.computer().start();
  const { id } = await app.profiles.create({ name: 'Maya', avatar: AVATAR });
  await app.profiles.select(id);
  return { app, id, barn: app.library.activity('barn')! };
}

describe('the hooks', () => {
  it('render again when what they show has changed, and only then', async () => {
    const { app, id, barn } = await withMaya();
    const child = watch(app, useActiveProfile);
    const names = watch(app, () => useProfiles((state) => state.profiles));
    const attempts = watch(app, () => useProgress((state) => state.attempts));
    const sessions = watch(app, () => useProgress((state) => state.sessions));
    const missions = watch(app, () => useProgress((state) => state.missionsDone));
    const activities = watch(app, () => useWorkshop((state) => state.activities));
    const lessons = watch(app, () => useWorkshop((state) => state.lessons));
    const music = watch(app, () => useSettings((settings) => settings.music));
    const content = watch(app, useContent);
    const collections = watch(app, () => useNotes((state) => state.collections));
    const all = { child, names, attempts, sessions, missions, activities, lessons, music, content, collections };
    const changedBy = async (work: () => Promise<unknown> | void) => {
      const before = Object.entries(all).map(([name, view]) => [name, view.renders(), view.now()] as const);
      await act(async () => void (await work()));
      return before.filter(([name, renders, value]) => {
        const view = all[name as keyof typeof all];
        expect(view.renders() > renders).toBe(view.now() !== value);
        return view.now() !== value;
      }).map(([name]) => name);
    };

    expect(await changedBy(() => app.progress.finish(result(barn)))).toEqual(['child', 'names', 'attempts']);
    expect(await changedBy(() => app.progress.saveSession(halfway(barn)))).toEqual(['sessions']);
    expect(await changedBy(() => app.progress.finish(result(barn)))).toEqual(['child', 'names', 'attempts', 'sessions']);
    expect(await changedBy(() => app.progress.finishMission('ocean'))).toEqual(['missions']);
    expect(await changedBy(() => app.progress.finishMission('rocket'))).toEqual(['child', 'names', 'missions']);
    expect(await changedBy(() => app.workshop.save(game('mine')))).toEqual(['activities']);
    expect(await changedBy(() => app.workshop.saveLesson({ title: { en: 'Monday' }, steps: [] }))).toEqual(['lessons']);
    expect(await changedBy(() => app.settings.update({ music: 0.1 }))).toEqual(['music']);
    expect(await changedBy(() => app.settings.update({ music: 0.1, muted: true }))).toEqual([]);
    expect(await changedBy(() => app.notes.toggleFavorite('cow'))).toEqual([]);
    expect(await changedBy(() => app.notes.saveCollection({ name: 'Pets', resourceIds: ['cat', 'dog'] }))).toEqual(['collections']);
    // Asking for something that is so already changes nothing.
    expect(await changedBy(() => app.workshop.mend())).toEqual([]);
    expect(await changedBy(() => app.workshop.remove(['nobody']))).toEqual([]);
    expect(await changedBy(() => app.progress.dropSession('barn'))).toEqual([]);
    expect(await changedBy(() => app.progress.finishMission('ocean'))).toEqual([]);
    expect(await changedBy(() => app.progress.findSurprise('nest'))).toEqual(['child', 'names']);
    expect(await changedBy(() => app.progress.findSurprise('nest'))).toEqual([]);
    expect(await changedBy(() => app.progress.forgetOlderThan(30))).toEqual([]);
    expect(await changedBy(() => app.content.cleanUp())).toEqual([]);
    expect(child.now()).toBe(app.profiles.active());
    expect(child.now()!.id).toBe(id);
  });

  it('know in which language a child plays', async () => {
    const { app, id } = await withMaya();
    const lang = watch(app, usePlayLang);
    act(() => app.settings.update({ lang: 'fr' }));
    expect(lang.now()).toBe('fr');
    act(() => app.settings.update({ playLang: 'en' }));
    expect(lang.now()).toBe('en');
    await act(async () => void (await app.profiles.update(id, { lang: 'ar' })));
    expect(lang.now()).toBe('ar');
    await act(async () => app.profiles.select(null));
    expect(lang.now()).toBe('en');
  });

  it('follow a signal of the platform', () => {
    const online = createSignal(true);
    const { result: current } = renderHook(() => useSignal(online));
    expect(current.current).toBe(true);
    act(() => online.set(false));
    expect(current.current).toBe(false);
  });

  it('say when they are used in the wrong place', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useApp())).toThrow('AppProvider');
  });
});

describe('texts', () => {
  const K = defineStrings('test', { hello: { en: 'Hello', fr: 'Bonjour', ar: 'مَرْحَبًا' } });
  function Hello() {
    const { t, dir } = useLocale();
    return <p dir={dir}>{t(K.hello)}</p>;
  }

  it('are shown in the chosen language, with or without vowel marks', async () => {
    const app = await world.computer().start();
    render(<AppProvider app={app}><Hello /></AppProvider>);
    act(() => app.settings.update({ lang: 'fr' }));
    expect(screen.getByText('Bonjour').dir).toBe('ltr');
    act(() => app.settings.update({ lang: 'ar' }));
    expect(screen.getByText('مَرْحَبًا').dir).toBe('rtl');
    act(() => app.settings.update({ tashkeel: false }));
    expect(screen.getByText('مرحبا')).toBeDefined();
  });

  it('can be reworded by an administrator, without a new app', async () => {
    const own = await createWorld();
    const app = await own.computer().start();
    app.settings.update({ lang: 'en' });
    render(<AppProvider app={app}><Hello /></AppProvider>);
    expect(screen.getByText('Hello')).toBeDefined();
    await own.server.publish([await farm(undefined, { catalog: zCatalog.parse({ ...CATALOG, translations: [{ id: K.hello.id, text: { en: 'Good morning' } }] }) })]);
    await act(async () => {
      await app.content.check();
      await app.content.install(['zero1-core']);
    });
    expect(screen.getByText('Good morning')).toBeDefined();
  });
});
