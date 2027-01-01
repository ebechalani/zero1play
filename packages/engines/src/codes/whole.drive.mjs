// Plays the ready-made activities as children do, in the real player from the first round to the last:
// node packages/engines/src/codes/whole.drive.mjs [words of a name]
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { toRoman } from './roman.ts';
import { tableOf } from './tables.ts';

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };
const LYING = { viewport: { width: 844, height: 390 }, hasTouch: true };

/** Looks at the stage and marks what a clever child would touch next. False while there is nothing to do. */
function findNext({ braille, morse, romans }) {
  const all = (selector) => [...document.querySelectorAll(selector)];
  const one = (selector) => document.querySelector(selector);
  const letterOf = (table, sign) => Object.keys(table).find((letter) => table[letter] === sign);
  const dotsIn = (cell) => [...cell.querySelectorAll('[data-raised]')].map((dot) => dot.dataset.dot).sort().join('');
  const beatsIn = (beats) => [...beats.children].map((beat) => (beat.dataset.beat === 'long' ? '-' : '.')).join('');
  const now = '.codes-letters > [data-now]';
  const asked = () => (one(`${now} .codes-letter`) ?? one('.codes-big-letter'))?.textContent.toLowerCase();
  const digits = (text) => Number([...text].map((digit) => ('٠١٢٣٤٥٦٧٨٩'.includes(digit) ? '٠١٢٣٤٥٦٧٨٩'.indexOf(digit) : digit)).join(''));
  const lit = (lamp) => (lamp.querySelector('.codes-bulb[data-on]') ? digits(lamp.querySelector('.codes-stand').textContent) : 0);
  const romanAsked = () => digits(all('.codes-panel .sr-only')[0].textContent.match(/[IVXLCDM]+$/)[0].replace(/.+/, (text) => romans.indexOf(text)));
  // Whoever still taps after the right answer may hit a tile of the next round.
  const isDone = () => one('.z1-tile[data-state="correct"]') !== null && !one('.codes-letters') || (one('.codes-letters') !== null && !one(now));
  const next = () => {
    if (isDone()) return null;
    if (one('.codes-pad')) return all('.codes-dot-key').find((key) => braille[asked()]?.includes(key.dataset.key) && !key.hasAttribute('data-raised'));
    if (one('.codes-desk')) {
      const beat = morse[asked()]?.[all('.codes-tape > .codes-beats > i:not([data-ghost])').length];
      return beat && one(`.codes-beat-button[data-beat="${beat === '-' ? 'long' : 'short'}"]:not([aria-disabled])`);
    }
    if (one('.codes-row')) return one(`[data-piece="${romans[digits(one('.codes-goal > b').textContent)][all('.codes-row > .codes-stone').length]}"]`);
    if (one('.codes-lamp[data-worth]')) return all('.codes-lamp').find((lamp) => (digits(one('.codes-number').textContent) & lamp.dataset.worth) > 0 !== (lamp.ariaPressed === 'true'));
    const isLamps = one('.codes-lamp-row') !== null;
    if (isLamps || one('[data-look="stone"], [data-look="clock"]')) {
      const value = isLamps ? all('.codes-lamp-row > .codes-lamp').reduce((sum, lamp) => sum + lit(lamp), 0) : romanAsked();
      const typed = one('.codes-typed');
      if (!typed) return all('.z1-tile').find((tile) => digits(tile.textContent) === value);
      const digit = String(value)[typed.textContent.length];
      return all('.z1-pad button, .z1-key').find((key) => key.textContent !== '' && String(digits(key.textContent)) === digit);
    }
    const box = one(now) ?? one('.codes-panel');
    const cell = box?.querySelector('.codes-cell');
    const beats = box?.querySelector('.codes-beats');
    const letter = cell ? letterOf(braille, dotsIn(cell)) : beats && letterOf(morse, beatsIn(beats));
    return all('.codes-letter-tile').find((tile) => tile.querySelector('b').textContent.toLowerCase() === letter);
  };
  all('[data-next]').forEach((element) => element.removeAttribute('data-next'));
  const found = next();
  found?.setAttribute('data-next', '');
  return Boolean(found);
}

const romans = Array.from({ length: 400 }, (_, i) => (i === 0 ? '' : toRoman(i)));

const whole = (activity, level, lang, how, options) =>
  check(`${activity} at level ${level}, ${lang}, ${how}`, `demo=player/games&name=Play&activity=${activity}&level=${level}&lang=${lang}&seed=${level * 7}`, async ({ page, tap }) => {
    const known = { braille: Object.fromEntries(tableOf('braille', lang)), morse: Object.fromEntries(tableOf('morse', lang)), romans };
    const isDone = () => page.locator('pre').count();
    for (let steps = 0; steps < 400 && !(await isDone()); steps++) {
      const next = page.locator('[data-next]');
      if (await page.evaluate(findNext, known)) {
        if (how === 'keys') await next.press('Enter', { timeout: 3000 }).catch(() => {});
        else if (how === 'finger') await tap(next).catch(() => {});
        else await next.click({ force: true, timeout: 3000 }).catch(() => {});
      }
      await page.waitForTimeout(how === 'keys' ? 250 : 180);
    }
    truthy('the game never ended', await isDone());
    const { completed, rounds, firstTry, questions, mistakes } = JSON.parse(await page.locator('pre').textContent());
    truthy('it was left before the end', completed && rounds === 6);
    equal('right the first time', firstTry, questions);
    equal('mistakes', mistakes, 0);
  }, options);

for (const activity of ['dots-you-can-read', 'the-telegraph', 'numbers-of-the-romans', 'zero-and-one-lamps']) {
  whole(activity, 1, 'ar', 'finger', PHONE);
  whole(activity, 2, 'en', 'keys');
  whole(activity, 3, 'fr', 'finger', LYING);
  whole(activity, 3, 'ar', 'mouse');
}

await runChecks();
