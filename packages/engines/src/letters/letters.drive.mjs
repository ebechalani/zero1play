// Plays the four games with letters in a real browser: with a mouse, with fingers and with keys only.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query = '') => `demo=engines/letters/letters&name=${name}${query}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const reports = async (table) => (await table.log()).filter((line) => /^(attempt|solved|complete|ignored)/.test(line));
const until = ({ page }, count, word) =>
  page.waitForFunction(([count, word]) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith(word)).length >= count, [count, word]);
const hint = ({ page }) => page.getByRole('button', { name: 'Hint' }).first().click();
/** Every finished round tells the end once. */
const endsOnce = async (table) => {
  await until(table, 1, 'complete');
  const all = await reports(table);
  equal('last reports', all.slice(-2), ['solved', 'complete']);
  return all;
};
const plain = (word) => word.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/g, 'oe').toLowerCase();

const tiles = ({ page }) => page.locator('[data-piece^="tile-"]');
const glowing = ({ page }) => page.locator('[data-piece]:has([data-state="hint"])').first();

check('a missing letter: one tap, and a wrong one shakes its head', demo('Missing'), async (table) => {
  const { page } = table;
  equal('letters', await tiles(table).count(), 3);
  for (let i = 0; i < 3 && !(await reports(table)).some((line) => line.includes(': correct')); i++) {
    await page.locator(`[data-piece="tile-${i}"]`).click();
    await page.waitForTimeout(900);
  }
  const all = await endsOnce(table);
  equal('right ones', all.filter((line) => line.includes('correct')).length, 1);
});

check('missing letters are pulled into their places', demo('Missing', '&level=2'), async (table) => {
  const { page } = table;
  await hint(table);
  await hint(table);
  for (let i = 0; i < 2 && (await page.locator('.le-well[data-next]').count()); i++) {
    const from = await glowing(table).boundingBox();
    const to = await page.locator('.le-well[data-next]').boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(700);
  }
  await endsOnce(table);
}, { viewport: { width: 1366, height: 768 } });

check('missing letters on the keyboard, with fingers, in Arabic', demo('Missing', '&level=3&lang=ar'), async (table) => {
  const { page } = table;
  await page.locator('.z1-harness-bar button').first().click();
  await page.locator('.z1-harness-bar button').first().click();
  for (let i = 0; i < 3 && (await page.locator('.z1-key[data-glow]').count()); i++) {
    await table.tap(page.locator('.z1-key[data-glow]'));
    await page.waitForTimeout(500);
  }
  await endsOnce(table);
}, PHONE);

check('a word is built with fingers', demo('Build', '&level=1&lang=ar'), async (table) => {
  const { page } = table;
  const count = await tiles(table).count();
  for (let turn = 0; turn < 12 && (await tiles(table).count()) > 0 && !(await reports(table)).includes('complete'); turn++) {
    const before = await tiles(table).count();
    for (let i = 0; i < before; i++) {
      if ((await tiles(table).count()) < before) break;
      await table.tap(tiles(table).nth(i));
      await page.waitForTimeout(850);
    }
  }
  truthy('there were letters', count >= 3);
  await endsOnce(table);
}, PHONE);

check('a word is built with keys only', demo('Build', '&level=2&lang=fr'), async (table) => {
  const { page } = table;
  await hint(table).catch(() => page.locator('.z1-harness-bar button').first().click());
  await page.locator('.z1-harness-bar button').first().click();
  for (let i = 0; i < 8 && (await glowing(table).count()); i++) {
    const letter = await glowing(table).locator('b').first().textContent();
    await page.keyboard.press(plain(letter.trim()));
    await page.waitForTimeout(250);
  }
  await endsOnce(table);
});

check('tiles are reached with Tab and Enter', demo('Build', '&level=1'), async (table) => {
  const { page } = table;
  const focused = () => page.evaluate(() => document.activeElement?.closest('[data-piece]')?.dataset.piece ?? document.activeElement?.dataset?.piece);
  for (let i = 0; i < 16 && !(await focused())?.startsWith('tile-'); i++) await page.keyboard.press('Tab');
  truthy('a tile has the focus', (await focused())?.startsWith('tile-'));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  truthy('something happened', (await tiles(table).count()) < 3 || (await page.locator('[data-state="retry"], .le-face[data-shake]').count()) > 0);
});

check('the hidden word: every right letter is a flower, every other one a cloud', demo('Guess', '&level=1'), async (table) => {
  const { page } = table;
  const word = (await page.locator('.le-clue').getAttribute('aria-label')).split('.')[0].toLowerCase();
  const wrong = [...'zxqjkvw'].filter((letter) => !word.includes(letter)).slice(0, 2);
  for (const letter of wrong) await page.keyboard.press(letter);
  await page.keyboard.press(wrong[0]);
  equal('clouds', await page.locator('.le-sky > span').count(), 2);
  await page.keyboard.press(word[0]);
  truthy('a flower is open', (await page.locator('.le-flower[data-open]').count()) >= 1);
  for (const letter of new Set(word.slice(1))) if (letter !== word[0]) await page.keyboard.press(letter);
  const all = await endsOnce(table);
  equal('questions', all.slice(0, 3).map((line) => line.replace(/ \(.*/, '')), ['solved', 'attempt word: correct', 'attempt clouds: correct']);
});

check('the hidden word: seven clouds bring rain, and all flowers bloom', demo('Guess', '&level=3'), async (table) => {
  const { page } = table;
  for (const letter of 'zxqjkvwyfubgdhmc') if ((await page.locator('.le-sky > span').count()) < 7) await page.keyboard.press(letter);
  await page.locator('.le-sky[data-rain]').waitFor();
  await page.locator('.le-trough > .le-whole').waitFor();
  equal('flowers that sleep', await page.locator('.le-flower:not([data-open])').count(), 0);
  await endsOnce(table);
});

check('the hidden word stands still in the pause, and a hint shows the picture', demo('Guess', '&level=3&lang=fr'), async (table) => {
  const { page } = table;
  const pause = page.locator('.z1-harness-bar').getByRole('button', { name: 'Pause' }).first();
  await pause.click();
  await page.keyboard.press('z');
  equal('clouds in the pause', await page.locator('.le-sky > span').count(), 0);
  await pause.click();
  equal('picture before', await page.locator('.le-clue[data-kind="picture"]').count(), 0);
  await page.locator('.z1-harness-bar button').first().click();
  await page.locator('.le-clue[data-kind="picture"]').waitFor();
  await page.locator('.z1-harness-bar button').first().click();
  await page.locator('.le-flower[data-open]').first().waitFor();
});

check('letters on balloons: a wrong one, then all right ones, with fingers', demo('InWord', '&level=2'), async (table) => {
  const { page } = table;
  const sign = (await page.locator('.le-sign').textContent()).trim();
  const balloons = page.locator('.le-balloon');
  const words = await balloons.evaluateAll((all) => all.map((balloon) => balloon.querySelector('.le-card').textContent.toLowerCase()));
  await table.tap(balloons.nth(words.findIndex((word) => !word.includes(sign))));
  await until(table, 1, 'attempt');
  for (let i = 0; i < words.length; i++) if (words[i].includes(sign)) await table.tap(balloons.nth(i));
  const all = await endsOnce(table);
  equal('slips', all.filter((line) => line.includes('retry')).length, 1);
  equal('right ones', all.filter((line) => line.includes('correct')).length, words.filter((word) => word.includes(sign)).length);
}, PHONE);

check('letters on balloons with keys only', demo('InWord', '&level=1'), async (table) => {
  const { page } = table;
  await page.locator('.z1-harness-bar button').first().click();
  await page.locator('.z1-harness-bar button').first().click();
  const isThere = () => page.evaluate(() => document.activeElement?.matches('.le-balloon[data-state="hint"]') ?? false);
  for (let i = 0; i < 45 && !(await isThere()); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await endsOnce(table);
});

for (const name of ['Missing', 'Build', 'Guess', 'InWord']) {
  for (const level of [1, 2, 3]) {
    check(`${name} ${level}: everything fits, on every screen`, demo(name, `&level=${level}`), async ({ page }) => {
      const problems = [];
      const misfits = () =>
        page.evaluate(() => {
          const stage = document.querySelector('.z1-pad-stage, .le-table, .le-heaven').getBoundingClientRect();
          const pad = document.querySelector('.z1-pad')?.getBoundingClientRect();
          const names = '.z1-pad, .z1-key, .le-picture, .le-board, .le-well, .le-clue, .le-trough, .le-flower, .le-sign, .le-rings, .le-ball, .le-card, .le-tray, [data-piece]';
          const out = [...document.querySelectorAll(names)].filter((element) => {
            const box = element.getBoundingClientRect();
            // Balloons sway a little.
            const isOutside = box.left < stage.left - 5 || box.right > stage.right + 5 || box.top < stage.top - 5 || box.bottom > stage.bottom + 9;
            const isCovered = pad && !element.closest('.z1-pad') && box.left < pad.right - 1 && box.right > pad.left + 1 && box.top < pad.bottom - 1 && box.bottom > pad.top + 1;
            return isOutside || isCovered;
          });
          const cards = [...document.querySelectorAll('.le-card, .le-ball')].map((card) => card.getBoundingClientRect());
          const meets = cards.some((one, i) => cards.some((other, j) => i < j && one.left < other.right - 4 && other.left < one.right - 4 && one.top < other.bottom - 4 && other.top < one.bottom - 4));
          return [...new Set(out.map((element) => `${element.className || element.tagName} (${['left', 'top', 'right', 'bottom'].map((side) => Math.round(element.getBoundingClientRect()[side] - stage[side]))})`)), ...(meets ? ['balloons meet'] : [])].join(', ');
        });
      for (const lang of ['English', 'Français', 'العربية']) {
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.locator('.z1-harness-bar').getByRole('button', { name: lang }).click();
        for (const [width, height] of [[360, 640], [390, 844], [844, 390], [1024, 768], [1920, 1080]]) {
          await page.setViewportSize({ width, height });
          let out = 'not looked yet';
          // Long, because the computer may be busy with other things.
          for (let i = 0; i < 40 && out; i++) {
            await page.waitForTimeout(120);
            out = await misfits();
          }
          if (out) problems.push(`${lang} ${width}x${height}: ${out}`);
        }
      }
      equal('things that do not fit', problems, []);
    });
  }
}

await runChecks();
