import { createRng, LANGS } from '@zero1/core';
import { ordersIn, unvowelledWords } from '@zero1/i18n';
import { describe, expect, it } from 'vitest';
import { answerOf, LOOKS, planClock, STEPS, type ClockRound, type Wish } from './rounds.ts';
import { DAY, digitsOf, handAt, hourAngle, hourOf, isSameDial, minuteAngle, minuteOf, turnBetween, turnHand } from './times.ts';
import { laterWords, LENGTHS, timeWords } from './words.ts';

const at = (hour: number, minute = 0) => hour * 60 + minute;
const FIVES = Array.from({ length: 288 }, (_, i) => i * 5);

describe('what people say', () => {
  const say = (lang: 'en' | 'fr' | 'ar', hour: number, minute = 0) => timeWords(at(hour, minute), lang);

  it('in English', () => {
    expect([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((minute) => say('en', 15, minute))).toEqual([
      'three o’clock', 'five past three', 'ten past three', 'a quarter past three', 'twenty past three', 'twenty-five past three',
      'half past three', 'twenty-five to four', 'twenty to four', 'a quarter to four', 'ten to four', 'five to four',
    ]);
    expect(say('en', 12)).toBe('twelve o’clock');
    expect(say('en', 12, 45)).toBe('a quarter to one');
    expect(say('en', 23, 50)).toBe('ten to twelve');
    expect(say('en', 4, 1)).toBe('one minute past four');
    expect(say('en', 4, 59)).toBe('one minute to five');
    expect(say('en', 4, 22)).toBe('twenty-two minutes past four');
  });
  it('in French', () => {
    expect([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((minute) => say('fr', 16, minute))).toEqual([
      'quatre heures', 'quatre heures cinq', 'quatre heures dix', 'quatre heures et quart', 'quatre heures vingt', 'quatre heures vingt-cinq',
      'quatre heures et demie', 'cinq heures moins vingt-cinq', 'cinq heures moins vingt', 'cinq heures moins le quart', 'cinq heures moins dix', 'cinq heures moins cinq',
    ]);
    expect([say('fr', 0), say('fr', 12), say('fr', 1), say('fr', 13)]).toEqual(['minuit', 'midi', 'une heure', 'une heure']);
    expect([say('fr', 12, 30), say('fr', 0, 30), say('fr', 1, 30)]).toEqual(['midi et demi', 'minuit et demi', 'une heure et demie']);
    expect([say('fr', 11, 45), say('fr', 23, 40), say('fr', 12, 50)]).toEqual(['midi moins le quart', 'minuit moins vingt', 'une heure moins dix']);
    expect([say('fr', 3, 1), say('fr', 3, 21), say('fr', 3, 42), say('fr', 3, 51)]).toEqual(['trois heures une', 'trois heures vingt et une', 'trois heures quarante-deux', 'trois heures cinquante et une']);
  });
  it('in Arabic', () => {
    expect([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((minute) => say('ar', 16, minute))).toEqual([
      'السَّاعَةُ الرَّابِعَة', 'السَّاعَةُ الرَّابِعَةُ وَخَمْسُ دَقَائِق', 'السَّاعَةُ الرَّابِعَةُ وَعَشْرُ دَقَائِق', 'السَّاعَةُ الرَّابِعَةُ وَالرُّبْع',
      'السَّاعَةُ الرَّابِعَةُ وَعِشْرُونَ دَقِيقَة', 'السَّاعَةُ الرَّابِعَةُ وَخَمْسٌ وَعِشْرُونَ دَقِيقَة', 'السَّاعَةُ الرَّابِعَةُ وَالنِّصْف',
      'السَّاعَةُ الْخَامِسَةُ إِلَّا خَمْسًا وَعِشْرِينَ دَقِيقَة', 'السَّاعَةُ الْخَامِسَةُ إِلَّا عِشْرِينَ دَقِيقَة', 'السَّاعَةُ الْخَامِسَةُ إِلَّا الرُّبْع',
      'السَّاعَةُ الْخَامِسَةُ إِلَّا عَشْرَ دَقَائِق', 'السَّاعَةُ الْخَامِسَةُ إِلَّا خَمْسَ دَقَائِق',
    ]);
    // The two hours of two words do not change with their place in the sentence.
    expect([say('ar', 11), say('ar', 11, 15), say('ar', 12, 30)]).toEqual(['السَّاعَةُ الْحَادِيَةَ عَشْرَة', 'السَّاعَةُ الْحَادِيَةَ عَشْرَةَ وَالرُّبْع', 'السَّاعَةُ الثَّانِيَةَ عَشْرَةَ وَالنِّصْف']);
    expect([1, 2, 3, 12, 18, 21, 42].map((minute) => say('ar', 1, minute).replace('السَّاعَةُ الْوَاحِدَةُ وَ', ''))).toEqual([
      'دَقِيقَةٌ وَاحِدَة', 'دَقِيقَتَان', 'ثَلَاثُ دَقَائِق', 'اثْنَتَا عَشْرَةَ دَقِيقَة', 'ثَمَانِيَ عَشْرَةَ دَقِيقَة', 'إِحْدَى وَعِشْرُونَ دَقِيقَة', 'اثْنَتَانِ وَأَرْبَعُونَ دَقِيقَة',
    ]);
  });

  it.each(LANGS)('every minute of the day, and never the same for two times on the dial: %s', (lang) => {
    const said = new Map<string, number>();
    for (let time = 0; time < DAY; time++) {
      const words = timeWords(time, lang);
      expect(words).not.toMatch(/undefined|NaN|\s\s|^\s|\s$/);
      const before = said.get(words);
      if (before !== undefined) expect(isSameDial(before, time), words).toBe(true);
      said.set(words, time);
    }
    // French has a word of its own for the middle of the day and of the night.
    expect(said.size).toBeGreaterThanOrEqual(720);
  });
  it('reads five-minute times of the day back to the same time', () => {
    const numbers = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    const parts: Record<string, number> = { five: 5, ten: 10, 'a quarter': 15, twenty: 20, 'twenty-five': 25, half: 30 };
    for (const time of FIVES) {
      const words = timeWords(time, 'en');
      const [, full] = /^(\w+) o’clock$/.exec(words) ?? [];
      const [, part, way, hour] = /^(.+) (past|to) (\w+)$/.exec(words) ?? [];
      const back = full ? at(numbers.indexOf(full)) : at(numbers.indexOf(hour)) + (way === 'past' ? 1 : -1) * parts[part];
      expect(isSameDial(back, time), `${time}: ${words}`).toBe(true);
    }
  });
  it('has all vowel marks and gives no orders', () => {
    const all = [...Array.from({ length: 720 }, (_, time) => timeWords(time, 'ar')), ...LENGTHS.map((length) => laterWords(length, 'ar'))];
    expect(all.flatMap((words) => [...unvowelledWords(words), ...ordersIn(words)])).toEqual([]);
  });
});

describe('the hands', () => {
  it('move together, as in a real clock', () => {
    expect(turnHand(at(3), 'minute', 180, 30)).toBe(at(3, 30));
    expect(turnHand(at(3, 45), 'minute', 90, 15)).toBe(at(4));
    expect(turnHand(at(12), 'minute', -30, 5)).toBe(at(11, 55));
    expect(turnHand(at(3, 45), 'hour', 62, 5)).toBe(at(5, 45));
    expect(turnHand(at(3), 'minute', 25, 1)).toBe(at(3, 4));
    expect(hourAngle(at(3, 30))).toBe(105);
  });
  it('are found by a finger', () => {
    for (const time of FIVES) {
      const [hour, minute] = [hourAngle(time), minuteAngle(time)];
      expect(handAt(time, minute, 78)).toBe('minute');
      if (Math.abs(turnBetween(hour, minute)) > 24) expect(handAt(time, hour, 40)).toBe('hour');
    }
    // Both point up. The inner part belongs to the short one.
    expect(handAt(0, 2, 30)).toBe('hour');
    expect(handAt(0, 2, 90)).toBe('minute');
  });
  it('take the short way', () => {
    expect([turnBetween(350, 10), turnBetween(10, 350), turnBetween(0, 180)]).toEqual([20, -20, -180]);
  });
});

describe('rounds', () => {
  const WISHES: Wish[] = (['read', 'set', 'later'] as const).flatMap((mode) =>
    STEPS.flatMap((step) => LOOKS.flatMap((look) => [true, false].flatMap((day) => [true, false].map((across) => ({ mode, step, look, day, across, isChoosing: true, count: 7 }))))),
  );
  const each = (check: (round: ClockRound, wish: Wish) => void) => {
    for (const wish of WISHES) for (let seed = 1; seed <= 25; seed++) for (const round of planClock(createRng(seed), wish)) check(round, wish);
  };

  it('offer three different times, and one of them is right', () => {
    each((round, { day }) => {
      if (round.mode === 'set') return;
      const { choices } = round;
      expect(choices).toHaveLength(3);
      expect(choices.filter((time) => isSameDial(time, answerOf(round)))).toEqual([answerOf(round)]);
      for (const lang of LANGS) expect(new Set(choices.map((time) => timeWords(time, lang))).size).toBe(3);
      expect(new Set(choices.map((time) => digitsOf(time, day).join())).size).toBe(3);
    });
  });
  it('keep to the steps of the level', () => {
    each((round, { step }) => {
      expect(round.time % step).toBe(0);
      expect(answerOf(round) % step).toBe(0);
    });
  });
  it('begin with something to do', () => {
    each((round, { step }) => {
      if (round.mode !== 'set') return;
      expect(isSameDial(round.start, round.time)).toBe(false);
      expect(round.start % step).toBe(0);
    });
  });
  it('pass the full hour only when they should, and end before night', () => {
    let passed = 0;
    each((round, { across, step }) => {
      if (round.mode !== 'later') return;
      const { time, add } = round;
      expect(LENGTHS).toContain(add);
      expect(time + add).toBeLessThanOrEqual(at(21));
      expect(hourOf(time)).toBeGreaterThanOrEqual(6);
      const isPassed = minuteOf(time) + (add % 60) > 60;
      if (!across) expect(isPassed).toBe(false);
      else if (step <= 5 && add % 60 > step) {
        expect(isPassed).toBe(true);
        passed++;
      }
    });
    expect(passed).toBeGreaterThan(100);
  });
  it('ask every time of the day once in a game about later', () => {
    for (const [step, across] of [[30, false], [5, false], [1, true]] as const)
      for (let seed = 1; seed <= 200; seed++) {
        const rounds = planClock(createRng(seed), { mode: 'later', step, across, look: 'digits', day: false, isChoosing: true, count: 6 });
        expect(new Set(rounds.map((round) => answerOf(round) % 720)).size).toBe(6);
      }
  });
  it('get harder: full hours before half ones, and no time twice', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const wish: Wish = { mode: 'read', step: 30, look: 'digits', day: false, across: false, isChoosing: true, count: 5 };
      const times = planClock(createRng(seed), wish).map(({ time }) => time);
      expect(times.slice(0, 2).every((time) => minuteOf(time) === 0)).toBe(true);
      expect(times.filter((time) => minuteOf(time) === 30).length).toBeGreaterThanOrEqual(2);
      expect(new Set(times).size).toBe(5);
    }
  });
});
