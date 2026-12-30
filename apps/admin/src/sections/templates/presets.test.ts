import { describe, expect, it } from 'vitest';
import { zActivity, type DifficultyPresets, type EngineLogic } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { countOwn, isOwn, settingsOf, variantOf, variantsWith, withSetting, withSettings, type Preset, type Setting } from './presets.ts';

const engine = (id: keyof typeof ENGINES) => ENGINES[id] as EngineLogic;
const setting = (id: keyof typeof ENGINES, name: string) => engine(id).settings.find((one) => one.id === name) as Setting;

/** What somebody would do on the page: one control after the other. */
function play(id: keyof typeof ENGINES, start: Preset, steps: [name: string, value: unknown, level?: 1 | 2 | 3][], difficulty: DifficultyPresets = {}): Preset {
  const usual = settingsOf(engine(id), difficulty);
  return steps.reduce((preset, [name, value, level = 1]) => withSetting(preset, settingsOf(engine(id), difficulty, preset), usual, setting(id, name), value, level), start);
}

describe('withSetting', () => {
  it('writes down what differs, and forgets it when it is put back', () => {
    expect(play('memory', {}, [['pairs', 4]])).toEqual({ levels: { 1: { pairs: 4 } } });
    expect(play('memory', {}, [['pairs', 4], ['pairs', 9, 3], ['pairs', 3]])).toEqual({ levels: { 3: { pairs: 9 } } });
    expect(play('memory', {}, [['pairs', 4], ['pairs', 3]])).toEqual({});
  });

  it('compares with the levels that the administrators chose', () => {
    const difficulty = { memory: { 1: { pairs: 5 } } };
    expect(play('memory', {}, [['pairs', 3]], difficulty)).toEqual({ levels: { 1: { pairs: 3 } } });
    expect(play('memory', { levels: { 1: { pairs: 3 } } }, [['pairs', 5]], difficulty)).toEqual({});
  });

  it('takes along what one setting does to another', () => {
    const pushed = play('counting', {}, [['min', 7]]);
    expect(pushed).toEqual({ levels: { 1: { min: 7, max: 8 } } });
    expect(play('counting', pushed, [['min', 1]])).toEqual({ levels: { 1: { max: 8 } } });
  });

  it('always names the choice that makes it another game, and details only when they differ', () => {
    expect(play('memory', { pairing: 'same' }, [['pairing', 'word'], ['pairing', 'same']])).toEqual({ pairing: 'same' });
    expect(play('memory', { pairing: 'same' }, [['peek', false]])).toEqual({ pairing: 'same', peek: false });
    expect(play('memory', { pairing: 'same' }, [['peek', false], ['peek', true]])).toEqual({ pairing: 'same' });
  });

  it('leaves everything else alone', () => {
    const own = { mode: 'program', later: 'kept', levels: { 1: { cols: 5, other: 1 }, 2: { walls: 9 } } };
    expect(play('robot-grid', own, [['cols', 4]])).toEqual({ mode: 'program', later: 'kept', levels: { 1: { other: 1 }, 2: { walls: 9 } } });
  });
});

it('tells what is not as usual', () => {
  const usual = settingsOf(engine('memory'), {});
  const now = settingsOf(engine('memory'), {}, { pairing: 'word', peek: false, levels: { 1: { pairs: 4, rounds: 2 }, 3: { pairs: 9 } } });
  expect(isOwn(setting('memory', 'pairs'), now, usual, 1)).toBe(true);
  expect(isOwn(setting('memory', 'pairs'), now, usual, 2)).toBe(false);
  expect(isOwn(setting('memory', 'rounds'), now, usual, 1)).toBe(false);
  expect(isOwn(setting('memory', 'peek'), now, usual, 1)).toBe(true);
  expect(isOwn(setting('memory', 'pairing'), now, usual, 1)).toBe(false);
  expect(countOwn(engine('memory'), now, usual)).toBe(2);
  expect(variantOf(engine('memory'), now)).toBe('word');
  expect(variantOf(engine('sorting'), settingsOf(engine('sorting'), {}))).toBe('');
});

it('knows which variants have a setting', () => {
  const names = (id: keyof typeof ENGINES, name: string) => variantsWith(engine(id), setting(id, name), settingsOf(engine(id), {}))?.map(({ en }) => en);
  expect(names('match-words', 'pairs')).toEqual(['Join with ropes']);
  expect(names('match-words', 'rounds')).toEqual(['Choose the word', 'Choose the picture']);
  expect(names('memory', 'pairs')).toBeUndefined();
  expect(names('sorting', 'count')).toBeUndefined();
});

it('shows settings on a real game', () => {
  const time = '2026-01-01T00:00:00.000Z';
  const game = zActivity.parse({ schema: 1, id: 'g', version: 1, engine: { id: 'counting', version: '1.0.0' }, title: { en: 'g' }, config: { mode: 'add', objects: ['cow'], levels: { 1: { min: 20, max: 30 } } }, rules: { rounds: 3 }, createdAt: time, updatedAt: time });
  const settings = settingsOf(engine('counting'), {}, { mode: 'collect', layout: 'dice', levels: { 1: { min: 2, max: 4 } } });
  const whole = withSettings(game, engine('counting'), settings, false);
  expect(whole.config).toMatchObject({ mode: 'collect', layout: 'dice', objects: ['cow'], levels: { 1: { min: 2, max: 4, rounds: 5 }, 3: { min: 8, max: 20 } } });
  expect(whole.rules.rounds).toBeNull();
  expect(withSettings(game, engine('counting'), settings, true).config).toMatchObject({ mode: 'add', layout: 'scattered', levels: { 1: { min: 2, max: 4 } } });
});
