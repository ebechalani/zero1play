import { describe, expect, it } from 'vitest';
import { LANGS, type Catalog, type Mission, type RewardRule } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import { pluralForm, translate, type Locale } from '@zero1/i18n';
import { howToEarn as original } from '../../../../play/src/screens/me/room/how-to-earn.ts';
import { howToEarn, WORDS } from './app-words.ts';

const name = { en: 'Code Planet', fr: 'Planète code', ar: 'كَوْكَبُ الْبَرْمَجَة' };
const worlds = [{ id: 'code-planet', enabled: true, name }] as Catalog['worlds'];
const missions = [{ id: 'ship', status: 'published', title: name }] as Mission[];
const RULES: RewardRule[] = [
  { kind: 'welcome' },
  ...(['stars', 'worlds', 'improvement', 'perseverance', 'surprises', 'mastery', 'activities'] as const).map((kind) => ({ kind, count: 200 })),
  { kind: 'mastery', count: 1, worldId: 'code-planet' },
  { kind: 'mastery', count: 1, worldId: 'gone' },
  { kind: 'activities', count: 200, worldId: 'code-planet', engineId: 'memory' },
  { kind: 'activities', count: 200, worldId: 'gone', engineId: null },
  { kind: 'activities', count: 200, engineId: 'unknown' },
  ...Object.keys(ENGINES).map((engineId) => ({ kind: 'activities' as const, count: 200, engineId })),
  { kind: 'mission', missionId: 'ship' },
  { kind: 'mission', missionId: 'gone' },
];

describe('the words of the app in the preview', () => {
  it.each(LANGS)('are the same as in the app (%s)', (lang) => {
    const locale: Pick<Locale, 't' | 'tn'> = {
      t: (text, values) => translate(text, { lang, tashkeel: true }, values),
      tn: (phrase, count, values) => translate(pluralForm(phrase, count, lang), { lang, tashkeel: true }, { count, ...values }),
    };
    for (const rule of RULES)
      for (const missing of [1, 2, 3, 11, 100])
        expect(howToEarn(rule, missing, locale, { worlds, stories: missions }), `${JSON.stringify(rule)}, ${missing}`).toBe(original({ rule }, missing, locale, { worlds, missions }, '/me').text);
  });
  it('are all there', () => {
    for (const phrase of Object.values(WORDS)) for (const lang of LANGS) expect(phrase[lang]).not.toBe('');
  });
});
