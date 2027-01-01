// Opens locks and finds numbers in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/secret-code/secret-code.drive.mjs
import { createRng } from '@zero1/core';
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { secretCode } from './logic.ts';

const demo = (name, more = '') => `demo=engines/secret-code/secret-code&name=${name}${more}`;
/** The same rounds as in the workbench, to know what is secret. */
const roundsOf = (config, difficulty) => {
  const rules = { rounds: null, shuffle: true };
  const known = ['cat', 'star', 'owl'];
  return secretCode.plan(secretCode.schema.parse(config), { lang: 'en', numerals: 'western', difficulty, rng: createRng(1), catalog: {}, resource: (id) => (known.includes(id) ? { id, kind: 'object', image: {} } : undefined), rules });
};
const items = ['cat', 'star', 'owl'];

const sign = ({ page }, sign) => page.locator(`[data-piece="sign-${sign}"]`);
const key = ({ page }) => page.locator('.sc-key');
const notes = ({ page }) => page.locator('.sc-note:not([data-empty])').count();
const inDoor = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.sc-well')].map((well) => well.querySelector('[data-piece]')?.dataset.piece ?? null));
/** The lock has answered, and everything lies still. */
const answered = async (table, count) => {
  await table.page.waitForFunction((count) => document.querySelectorAll('.sc-note:not([data-empty])').length === count, count);
  await table.settled();
};
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith(report)), report);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line)).map((line) => line.replace(/ \(.*/, ''));

const [lock] = roundsOf({ items }, 1);
const other = [0, 1, 2, 3].find((sign) => !lock.code.includes(sign));

check('lock with the mouse: a wrong try, pegs that are right stay, and the door opens', demo('Game'), async (table) => {
  const { page } = table;
  const [a, b, c] = lock.code;
  await key(table).click({ force: true });
  equal('tries after an empty row', await notes(table), 0);
  // One is right, two are not.
  await sign(table, a).click();
  await table.settled();
  await table.mouse(await table.at(sign(table, b)), await table.at(table.target('place-2')));
  await table.settled();
  await table.mouse(await table.at(sign(table, other)), await table.at(table.target('place-1')));
  await table.settled();
  equal('the row', await inDoor(table), [a, other, b].map((sign) => `sign-${sign}`));
  await key(table).click({ force: true });
  await answered(table, 1);
  equal('what stays', await inDoor(table), [`sign-${a}`, null, null]);
  equal('signs asleep', await page.locator('.sc-home[data-asleep]').count(), 1);
  await sign(table, b).click();
  await table.settled();
  await sign(table, c).click();
  await table.settled();
  await key(table).click({ force: true });
  await page.locator('.sc-vault[data-open]').waitFor();
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt open: correct', 'attempt good: correct', 'attempt great: correct', 'complete']);
});

check('lock with a finger in Arabic: the first place is on the right, two pegs change places, one goes home', demo('Game', '&lang=ar'), async (table) => {
  const [first, last] = [await table.at(table.target('place-0')), await table.at(table.target('place-2'))];
  truthy('the first place is not on the right', first.x > last.x);
  for (const one of [0, 1, 2]) {
    await table.tap(sign(table, one));
    await table.settled();
  }
  await table.swipe(await table.at(sign(table, 0)), last);
  await table.settled();
  equal('the row', await inDoor(table), ['sign-2', 'sign-1', 'sign-0']);
  await table.tap(sign(table, 1));
  await table.settled();
  equal('after taking one out', await inDoor(table), ['sign-2', null, 'sign-0']);
  // Dropped beside everything it flies home.
  await table.swipe(await table.at(sign(table, 2)), { x: 20, y: 700 });
  await table.settled();
  equal('after missing', await inDoor(table), ['sign-2', null, 'sign-0']);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('lock with keys only', demo('Game'), async (table) => {
  const { page } = table;
  for (const one of lock.code) {
    await sign(table, one).focus();
    await page.keyboard.press('Enter');
    await table.settled();
  }
  equal('the focus', await table.focused(), 'sc-key');
  await page.keyboard.press('Enter');
  await reported(table, 'complete');
});

check('lock that only counts: the same row is no new try, tips lead to the code', demo('Clever', '&level=2&seed=1'), async (table) => {
  const { page } = table;
  const rows = [0, 1, 2, 3];
  for (const one of rows) await sign(table, one).click().then(() => table.settled());
  await key(table).click({ force: true });
  await answered(table, 1);
  equal('pegs that stay', (await inDoor(table)).filter(Boolean).length, 4);
  await key(table).click({ force: true });
  await page.locator('.sc-note[data-twin]').waitFor();
  equal('tries', await notes(table), 1);
  for (let round = 2; round < 12; round++) {
    // The first tip can be a single sign, the second one is a row.
    for (let ask = 0; ask < 2; ask++) {
      await page.getByRole('button', { name: 'Hint' }).first().click({ force: true });
      await page.waitForTimeout(250);
      truthy('a tip that nobody can see', (await page.locator('.sc-ghost, [data-sure], .sc-home[data-meant] [data-piece], .sc-key[data-ready]').count()) > 0);
    }
    await table.settled();
    for (let place = 0; place < 4; place++) {
      const ghost = await page.evaluate((place) => Number(document.querySelector(`[data-target="place-${place}"] .sc-ghost`)?.dataset.sign ?? -1), place);
      if (ghost >= 0) await sign(table, ghost).click().then(() => table.settled());
    }
    await key(table).click({ force: true });
    await answered(table, round);
    if (await page.locator('.sc-vault[data-open]').count()) break;
  }
  await reported(table, 'complete');
});

check('lock with signs that come twice', demo('Clever', '&level=3'), async (table) => {
  for (let place = 0; place < 4; place++) await sign(table, 0).click().then(() => table.settled());
  equal('the row', (await inDoor(table)).filter(Boolean).length, 4);
  await key(table).click({ force: true });
  await answered(table, 1);
});

check('nothing happens while the lock is paused', demo('Game', '&paused=1'), async (table) => {
  await sign(table, 0).click({ force: true });
  await key(table).click({ force: true });
  equal('the row', await inDoor(table), [null, null, null]);
});

check('the treasure waits while the game is paused', demo('Game', '&speed=0.5'), async (table) => {
  const { page } = table;
  for (const one of lock.code) await sign(table, one).click().then(() => table.settled());
  await key(table).click({ force: true });
  await page.locator('.sc-vault[data-open]').waitFor();
  const pause = page.locator('.z1-harness-bar button').last();
  await pause.click();
  await page.waitForTimeout(2500);
  truthy('something goes on in the pause', !(await table.log()).some((line) => /collect|^complete/.test(line)));
  await pause.click();
  await reported(table, 'complete');
});

const stone = ({ page }, value) => page.locator(`.sg-stone[data-value="${value}"]`);
/** The answer to this number was given, and the next one can be chosen. */
const choosing = async ({ page }, guess) => {
  await page.waitForFunction((guess) => document.querySelector('.sg-tries li:last-child')?.textContent === String(guess) && !document.querySelector('.sg-way'), guess);
  // The keys are heard a moment later, and nobody is as fast as this.
  await page.waitForTimeout(150);
};

check('number on stones with a finger: the balloon rises and sinks, stones that cannot be shake', demo('NumberGame', '&round=1'), async (table) => {
  const { secret } = roundsOf({ mode: 'number' }, 1)[1];
  let tries = 0;
  for (const guess of [1, 10].filter((guess) => guess !== secret)) {
    await table.tap(stone(table, guess));
    await table.page.locator(`.sg-way[data-answer="${guess < secret ? 'higher' : 'lower'}"]`).waitFor();
    tries++;
    await choosing(table, guess);
  }
  await table.tap(stone(table, secret === 1 ? 10 : 1));
  await table.page.waitForTimeout(300);
  equal('tries after a stone that is gone', await table.page.locator('.sg-tries li').count(), tries);
  await table.tap(stone(table, secret));
  await reported(table, 'complete');
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('number on the line with mouse and keys', demo('NumberGame', '&level=2&round=1'), async (table) => {
  const { page } = table;
  const { secret, max } = roundsOf({ mode: 'number' }, 2)[1];
  const line = page.locator('.sg-meadow');
  const { x, y, width, height } = await line.boundingBox();
  await table.mouse({ x: x + 80, y: y + height * 0.3 }, { x: x + width / 2, y: y + height * 0.3 });
  // The balloon follows with the next picture.
  await page.waitForTimeout(100);
  const middle = Number(await line.getAttribute('aria-valuenow'));
  truthy(`the middle is ${middle}`, Math.abs(middle - (max + 1) / 2) <= 1);
  await line.focus();
  await page.keyboard.press('ArrowRight');
  equal('one more', Number(await line.getAttribute('aria-valuenow')), middle + 1);
  await page.keyboard.press('Enter');
  if (middle + 1 !== secret) await choosing(table, middle + 1);
  for (let guard = 0; guard < 60; guard++) {
    const now = Number(await line.getAttribute('aria-valuenow'));
    if (now === secret) break;
    await page.keyboard.press(now < secret ? 'ArrowRight' : 'ArrowLeft');
  }
  await page.locator('.sg-ask').click({ force: true });
  await reported(table, 'complete');
});

check('number written with keys: halving finds it, and a number outside is no try', demo('NumberGame', '&level=3&lang=fr'), async (table) => {
  const { page } = table;
  const { secret, max } = roundsOf({ mode: 'number' }, 3)[0];
  let [low, high, tries] = [1, max, 0];
  while (tries < 12) {
    const guess = Math.floor((low + high) / 2);
    await page.keyboard.type(String(guess));
    await page.keyboard.press('Enter');
    tries++;
    if (guess === secret) break;
    await choosing(table, guess);
    if (guess < secret) low = guess + 1;
    else high = guess - 1;
    if (tries > 1) continue;
    await page.keyboard.type(String(guess));
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    equal('tries after a number that cannot be', await page.locator('.sg-tries li').count(), 1);
  }
  await reported(table, 'complete');
  equal('the reports', await reports(table), ['attempt found: correct', 'attempt good: correct', 'attempt great: correct', 'complete']);
});

check('whoever knows the next number does not wait for the balloon', demo('NumberGame', '&level=3&speed=0.5'), async (table) => {
  const { page } = table;
  const { secret, max } = roundsOf({ mode: 'number' }, 3)[0];
  const next = secret > max / 2 ? [1, 2] : [max, max - 1];
  await page.keyboard.type(String(next[0]));
  await page.keyboard.press('Enter');
  await page.locator('.sg-way').waitFor();
  await page.keyboard.type(String(next[1]));
  equal('what is written during the answer', await page.locator('.sg-number').textContent(), String(next[1]));
  await page.keyboard.press('Enter');
  await choosing(table, next[1]);
  equal('tries', await page.locator('.sg-tries li').count(), 2);
});

await runChecks();
