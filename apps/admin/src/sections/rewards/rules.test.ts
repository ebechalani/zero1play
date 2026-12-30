import { describe, expect, it } from 'vitest';
import { LANGS, zRewardRule, type RewardRule } from '@zero1/core';
import { pluralForm, translate, type Locale } from '@zero1/i18n';
import { newRule, sentenceOf, type Places } from './rules.ts';
import { RULES } from './strings.ts';

const places: Places = {
  worlds: [{ id: 'number-kingdom', name: { en: 'Number Kingdom', fr: 'Royaume des nombres', ar: 'مملكة الأعداد' } }],
  stories: [{ id: 'ship', title: { en: 'Repair the spaceship', fr: 'Réparer le vaisseau', ar: 'إصلاح المركبة' } }],
};
const say = (rule: RewardRule, lang: Locale['lang'] = 'en') =>
  sentenceOf(rule, {
    t: (text, values) => translate(text, { lang, tashkeel: false }, values),
    tn: (phrase, count, values) => translate(pluralForm(phrase, count, lang), { lang, tashkeel: false }, { count, ...values }),
  }, places);

describe('the sentence of a goal', () => {
  it('says what to do', () => {
    expect(say({ kind: 'stars', count: 35 })).toBe('Collect 35 stars');
    expect(say({ kind: 'activities', count: 3, worldId: 'number-kingdom' })).toBe('Finish 3 different games in Number Kingdom');
    expect(say({ kind: 'activities', count: 5, engineId: 'memory', worldId: 'number-kingdom' })).toMatch(/^Finish 5 different games of the kind “.+” in Number Kingdom$/);
    expect(say({ kind: 'mastery', count: 1, worldId: 'number-kingdom' })).toBe('Win 2 stars in the challenge of Number Kingdom');
    expect(say({ kind: 'mastery', count: 4 })).toBe('Win 2 stars in 4 challenges');
    expect(say({ kind: 'mission', missionId: 'ship' })).toBe('Finish the story “Repair the spaceship”');
    expect(say({ kind: 'surprises', count: 1 })).toBe('Find 1 hidden discovery');
  });
  it('counts as each language does', () => {
    expect(say({ kind: 'stars', count: 1 }, 'fr')).toBe('Récolter 1 étoile');
    expect([1, 2, 3, 11, 100].map((count) => say({ kind: 'stars', count }, 'ar'))).toEqual(['جمع نجمة واحدة', 'جمع نجمتين', 'جمع 3 نجوم', 'جمع 11 نجمة', 'جمع 100 نجمة']);
  });
  it('leaves out what no longer exists', () => {
    expect(say({ kind: 'activities', count: 2, worldId: 'gone' })).toBe('Finish 2 different games');
    expect(say({ kind: 'mission', missionId: 'gone' })).toBe('Finish a story');
  });
  it('is there for every kind of goal, which begins with a valid number', () => {
    for (const kind of Object.keys(RULES) as RewardRule['kind'][]) {
      const rule = newRule(kind, 'ship');
      expect(zRewardRule.parse(rule).kind).toBe(kind);
      for (const lang of LANGS) expect(say(rule, lang), `${kind} ${lang}`).not.toMatch(/[{}]|^$/);
    }
  });
});
