import { describe, expect, it } from 'vitest';
import { createActivity } from './activity.ts';
import { CATALOG, counting, ENGINES, memory, NOW, pick } from './fixtures.ts';
import { applyTheme, fittingTheme, themeSwapsPictures } from './theme.ts';

const [space, farm] = CATALOG.themes;
const make = (engine: typeof counting | typeof memory, ...ids: string[]) =>
  createActivity({ engine, resources: pick(...ids), catalog: CATALOG, lang: 'en', now: NOW, id: 'act_1' });

describe('applyTheme', () => {
  it('changes the scene and pictures that are only decoration', () => {
    const cows = make(counting, 'cow', 'hen');
    const themed = applyTheme(cows, space, ENGINES);
    expect(themed.scene).toEqual({ backgroundId: 'space-scene', characterId: 'fox', themeId: 'space', music: 'stars' });
    expect(themed.config).toEqual({ ...cows.config, objects: ['rocket', 'planet'] });
    expect({ ...themed, scene: cows.scene, config: cows.config }).toEqual(cows);
    expect(cows.config.objects).toEqual(['cow', 'hen']);
    expect(themeSwapsPictures(cows, space, ENGINES)).toBe(true);
  });
  it('never changes the pictures that are being learned', () => {
    const pairs = make(memory, 'cow', 'hen');
    expect(applyTheme(pairs, space, ENGINES).config).toEqual(pairs.config);
    expect(applyTheme(pairs, space, ENGINES).scene.themeId).toBe('space');
    expect(themeSwapsPictures(pairs, space, ENGINES)).toBe(false);
  });
  it('only changes the scene when the theme has no pictures, or the same ones', () => {
    const cows = make(counting, 'cow');
    expect(themeSwapsPictures(cows, { ...space, objectIds: [] }, ENGINES)).toBe(false);
    expect(themeSwapsPictures(applyTheme(cows, space, ENGINES), space, ENGINES)).toBe(false);
  });
  it('stores upgraded content together with the version it now has', () => {
    const old = { ...make(counting, 'cow'), engine: { id: 'counting', version: '1.0.0' }, config: { things: ['cow'] } };
    expect(applyTheme(old, space, ENGINES)).toMatchObject({ engine: { version: '2.1.0' }, config: { objects: ['rocket'] } });
    expect(applyTheme(old, { ...space, objectIds: [] }, ENGINES)).toMatchObject({ engine: { version: '1.0.0' }, config: { things: ['cow'] } });
  });
  it('still changes the scene of an activity whose engine is unknown', () => {
    const future = { ...make(counting, 'cow'), engine: { id: 'future', version: '1.0.0' } };
    expect(applyTheme(future, farm, ENGINES)).toMatchObject({ scene: { themeId: 'farm' }, config: future.config });
    expect(themeSwapsPictures(future, farm, ENGINES)).toBe(false);
  });
});

describe('fittingTheme', () => {
  const fits = (...ids: string[]) => fittingTheme(pick(...ids), CATALOG)?.id ?? null;
  it('goes by the pictures of the theme and by facts that name it', () => {
    expect(fits('rocket')).toBe('space');
    expect(fits('cow', 'horse')).toBe('farm');
    expect(fits('apple')).toBe('farm');
  });
  it('needs at least half of the pictures', () => {
    expect(fits('cow', 'tiger')).toBe('farm');
    expect(fits('cow', 'tiger', 'car')).toBeNull();
    expect(fits()).toBeNull();
  });
  it('does not use switched-off themes', () => {
    expect(fittingTheme(pick('rocket'), { themes: [{ ...space, enabled: false }] })).toBeNull();
  });
});
