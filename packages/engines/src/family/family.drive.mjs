// Plays with the family tree in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/family/family.drive.mjs
import { createRng, EMPTY_CATALOG, zActivity } from '@zero1/core';
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { family } from './logic.ts';

const demo = (name, more = '') => `demo=engines/family/family&name=${name}${more}`;
/** The rounds that the workbench plays: it uses the seed 1. */
const roundsOf = (config, difficulty, lang = 'en') =>
  family.plan(family.schema.parse(config), { lang, numerals: 'western', difficulty, rules: zActivity.shape.rules.parse(undefined), rng: createRng(1), catalog: EMPTY_CATALOG, resource: () => undefined });
const word = ({ page }, kin) => page.locator(`[data-word="${kin}"] button`);
const face = ({ page }, id) => page.locator(`.fam-person[data-id="${id}"]`);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report, times = 1) =>
  page.waitForFunction(([report, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent === report).length >= times, [report, times]);
/** A solved round has no button to hear the question. It comes with the next round, when touches count again. */
const open = ({ page }) => page.locator('.fam-hear').waitFor();

check('a whole game with the mouse, with a mistake in the first round', demo('Game'), async (table) => {
  const rounds = roundsOf({}, 1);
  for (const [i, { kin, choices }] of rounds.entries()) {
    await open(table);
    if (i === 0) {
      await word(table, choices.find((one) => one !== kin)).click();
      await reported(table, 'attempt who: retry');
    }
    await word(table, kin).click();
    await reported(table, 'complete', i + 1);
  }
  const all = await reports(table);
  equal('the first round', all.slice(0, 3), ['attempt who: retry', 'attempt who: correct', 'complete']);
  equal('reports', all.length, rounds.length * 2 + 1);
});

check('fingers find somebody, and whoever is touched by mistake says who they are', demo('Find', '&lang=ar&level=2&round=3'), async (table) => {
  const round = roundsOf({ mode: 'find' }, 2, 'ar')[3];
  const wrong = round.people.find(({ id, row }) => id !== 'me' && row === 0 && !round.fits.includes(id));
  await open(table);
  await table.tap(face(table, wrong.id));
  await table.page.locator(`.fam-person[data-id="${wrong.id}"] .fam-word`).waitFor();
  const told = await table.page.locator(`.fam-person[data-id="${wrong.id}"] .fam-word`).textContent();
  // Some browsers put the vowel marks in the wrong places, so that the page leaves them out. The voice always gets them.
  const said = (await table.log()).filter((line) => line.startsWith('say')).map((line) => (/\p{M}/u.test(told) ? line : line.replace(/\p{M}/gu, '')));
  truthy(`it is not said who that is: ${told} / ${said.join(' / ')}`, said.some((line) => line.includes(told.trim())));
  await table.tap(face(table, round.to));
  await reported(table, 'complete');
  equal('reports', await reports(table), ['attempt who: retry', 'attempt who: correct', 'complete']);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('everybody whom the word fits is right', demo('Find', '&level=2&round=4'), async (table) => {
  const round = roundsOf({ mode: 'find' }, 2)[4];
  await open(table);
  const other = round.fits.find((id) => id !== round.to) ?? round.to;
  await face(table, other).click();
  await reported(table, 'complete');
  equal('reports', await reports(table), ['attempt who: correct', 'complete']);
  equal('who is praised', await table.page.locator('.fam-person[data-look="right"]').getAttribute('data-id'), other);
});

check('with keys only, and the next round has the focus again', demo('Game'), async (table) => {
  const { page } = table;
  const [{ kin }] = roundsOf({}, 1);
  await open(table);
  await word(table, kin).focus();
  await page.keyboard.press('ArrowUp');
  truthy('the arrows do not walk', !(await word(table, kin).evaluate((button) => button === document.activeElement)));
  await word(table, kin).focus();
  await page.keyboard.press('Enter');
  await reported(table, 'complete');
  await open(table);
  await page.waitForTimeout(500);
  truthy('the focus is lost', await page.evaluate(() => document.activeElement?.closest('.fam-words') !== null));
});

check('hints show the way, and then leave two words', demo('Game', '&level=2&round=4'), async (table) => {
  const { page } = table;
  const { kin } = roundsOf({}, 2)[4];
  const bulb = page.getByRole('button', { name: 'Hint' }).first();
  await open(table);
  await bulb.click();
  await page.locator('.fam-clue').waitFor();
  truthy('the way does not glow', (await page.locator('.fam-person[data-look="way"] .fam-word').first().textContent()).startsWith('my '));
  await bulb.click();
  await page.locator('[data-word] [data-state="disabled"]').waitFor();
  equal('words that are left', await page.locator('[data-word] [data-state="idle"]').count(), 2);
  await word(table, kin).click();
  await reported(table, 'complete');
});

check('the solution is shown before the player goes on', demo('Game', '&level=3&round=7&reveal=1'), async (table) => {
  await table.page.locator('.fam-person[data-look="right"]').waitFor({ timeout: 5500 });
  equal('right words', await table.page.locator('[data-word] [data-state="correct"]').count(), 1);
  equal('reports', await reports(table), []);
});

check('while the game is paused nothing counts', demo('Game', '&paused=1'), async (table) => {
  const [{ kin }] = roundsOf({}, 1);
  await word(table, kin).click();
  await table.page.waitForTimeout(500);
  equal('reports', await reports(table), []);
});

check('ten quick taps count as one answer', demo('Game'), async (table) => {
  const [{ kin }] = roundsOf({}, 1);
  await open(table);
  const { x, y } = await table.at(word(table, kin));
  // All at once. A busy computer would need so long for one after the other that the next round had begun.
  const session = await table.page.context().newCDPSession(table.page);
  await Promise.all(Array.from({ length: 10 }, () => ['mousePressed', 'mouseReleased'].map((type) => session.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }))).flat());
  await reported(table, 'complete');
  equal('reports', await reports(table), ['attempt who: correct', 'complete']);
});

check('everybody in the tree says hello, also when the tablet is turned', demo('Game', '&level=3'), async (table) => {
  const { page } = table;
  await open(table);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  const outside = await page.evaluate(() => {
    const stage = document.querySelector('.fam-stage').getBoundingClientRect();
    return [...document.querySelectorAll('.fam-frame, .fam-name, .fam-board, .fam-choice')].filter((part) => {
      const { left, right, top, bottom } = part.getBoundingClientRect();
      return left < stage.left - 1 || right > stage.right + 1 || top < stage.top - 1 || bottom > stage.bottom + 1;
    }).length;
  });
  equal('parts outside of the stage', outside, 0);
  await face(table, 'me').click();
  truthy('the child says nothing', (await table.log()).some((line) => line.startsWith('say "That')));
  equal('reports', await reports(table), []);
});

await runChecks();
