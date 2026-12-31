// Builds trains in a real browser, with a mouse, fingers and keys.
//   node packages/engines/src/train/train.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/train/train&name=${name}${more}`;
const signal = ({ page }) => page.locator('.train-signal');
/** The shed is open and our train has rolled in, so its places can be measured. */
const isOpen = async ({ page }) => {
  await page.waitForSelector('.train-shed[data-open]');
  await page.waitForFunction(() => [...document.querySelectorAll('[data-layer="ours"] .train-roll')].every((roll) => roll.getAnimations().every(({ playState }) => playState === 'finished')));
};
const said = async ({ log }, words) => (await log()).filter((line) => line.startsWith('say ') && line.includes(words)).length;
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const reported = ({ page }, report) => page.waitForFunction((report) => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === report), report);
/** The names of the wagons in the station, from the locomotive to the end. */
const namesOf = ({ page }) => page.evaluate(() => [...document.querySelectorAll('[data-layer="model"] [data-wagon]')].map((wagon) => wagon.getAttribute('aria-label').split(': ')[1]));
/** Ids of the wagons in the shed by their names. */
const shedOf = ({ page }) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-choice] [data-piece]')].map((piece) => [piece.getAttribute('aria-label'), piece.dataset.piece])));
const stay = ({ page }) => page.evaluate(() => [...document.querySelectorAll('[data-layer="ours"] [data-target] [data-piece]')].length);

/** Remembers the train as a child does, lets it go, and says which wagon belongs where. */
async function remember(table, { press = () => signal(table).click() } = {}) {
  const names = await namesOf(table);
  const ids = await shedOf(table);
  await press();
  await isOpen(table);
  await table.settled();
  return { order: names.map((name) => ids[name]), strangers: Object.values(ids).filter((id) => !names.includes(Object.keys(ids).find((name) => ids[name] === id))) };
}

check('the mouse drags the wagons in any order, a stranger goes home, and the train leaves', demo('Game'), async (table) => {
  const { order, strangers } = await remember(table);
  const last = order.length - 1;
  await table.mouse(await table.at(table.piece(order[last])), await table.at(table.target(`place-${last}`)));
  await table.settled();
  equal('the last wagon', await table.whereIs(order[last]), `place-${last}`);
  await table.mouse(await table.at(table.piece(strangers[0])), await table.at(table.target('place-0')));
  await table.settled();
  equal('the stranger', await table.whereIs(strangers[0]), null);
  await table.piece(order[0]).click();
  await reported(table, 'complete');
  equal('the reports', await reports(table), [`attempt place-${last}: correct`, 'attempt place-0: retry', 'attempt place-0: correct', 'complete']);
});

check('a finger in Arabic: the locomotive is on the right, and taps fill the row from there', demo('Game', '&lang=ar&level=2'), async (table) => {
  const { page } = table;
  const { order } = await remember(table, { press: () => table.tap(signal(table)) });
  const [engine, first, second] = await Promise.all(['[data-layer="ours"] [data-engine]', '[data-target="place-0"]', '[data-target="place-1"]'].map(async (selector) => (await page.locator(selector).boundingBox()).x));
  truthy(`the locomotive leads from the right: ${engine} ${first} ${second}`, engine > first && first > second);
  await table.swipe(await table.at(table.piece(order[0])), await table.at(table.target('place-0')));
  await table.settled();
  for (const id of order.slice(1)) {
    await table.tap(table.piece(id));
    await table.settled();
  }
  await reported(table, 'complete');
  equal('the reports', await reports(table), [...order.map((_, i) => `attempt place-${i}: correct`), 'complete']);
}, { hasTouch: true, viewport: { width: 768, height: 1024 } });

check('with keys only, from the signal to the last wagon', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  const { order } = await remember(table, {
    press: async () => {
      await signal(table).focus();
      await page.keyboard.press('Enter');
    },
  });
  for (const id of order) {
    // Tab goes through the wagons that are left, and around the page.
    for (let i = 0; i < 80 && (await table.focused()) !== `piece ${id}`; i++) await page.keyboard.press('Tab');
    equal('in focus', await table.focused(), `piece ${id}`);
    await page.keyboard.press('Enter');
    await table.settled();
  }
  await reported(table, 'complete');
  equal('wrong ones', (await reports(table)).filter((line) => line.includes('retry')), []);
});

check('backwards: the last wagon comes first', demo('Backwards', '&level=2'), async (table) => {
  const { order } = await remember(table);
  truthy('the task is said', (await said(table, 'backwards')) === 1);
  await table.piece(order[0]).click();
  await table.settled();
  equal('the first wagon of the old train', await table.whereIs(order[0]), null);
  for (const id of order.toReversed()) {
    await table.piece(id).click();
    await table.settled();
  }
  await reported(table, 'complete');
});

check('neighbours: the wagon that is asked for lies beside the one that glows', demo('Neighbours', '&level=3'), async (table) => {
  const { page } = table;
  const { order } = await remember(table);
  for (let i = 0; i < 3; i++) {
    const place = await page.evaluate(() => Number(document.querySelector('.train-place[data-next]').dataset.wagon));
    const clue = await page.evaluate(() => Number(document.querySelector('.train-place[data-clue]').dataset.wagon));
    equal('how far they are from each other', Math.abs(place - clue), 1);
    await page.waitForFunction((count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('say "What was')).length === count, i + 1);
    truthy('the right word', (await table.log()).filter((line) => line.startsWith('say "What was')).at(-1).includes(place > clue ? 'behind' : 'in front'));
    truthy('it stands on the sign as well', (await page.locator('.train-sign').textContent()).includes(place > clue ? 'behind' : 'in front'));
    await table.piece(order[place]).click();
    await table.settled();
  }
  await reported(table, 'complete');
});

check('the signal brings the train back for a moment, and nobody can build meanwhile', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  const { order } = await remember(table);
  await table.piece(order[0]).click();
  await table.settled();
  await signal(table).click();
  await page.waitForSelector('[data-layer="model"][data-move="in"]');
  equal('the shed is closed', await page.locator('.train-shed[data-open]').count(), 0);
  await isOpen(table);
  equal('what was built is still there', await stay(table), 1);
  await signal(table).click();
  await isOpen(table);
});

check('ten quick taps on the signal and on wagons do no harm', demo('Game', '&level=1'), async (table) => {
  const { page } = table;
  const names = await namesOf(table);
  const ids = await shedOf(table);
  for (let i = 0; i < 10; i++) await signal(table).dispatchEvent('click');
  await isOpen(table);
  await table.settled();
  for (let i = 0; i < 5; i++) for (const name of names) await page.evaluate((id) => document.querySelector(`[data-choice] [data-piece="${id}"]`)?.click(), ids[name]);
  await reported(table, 'complete');
  equal('complete', (await reports(table)).filter((line) => line === 'complete').length, 1);
});

check('hints: the train comes back, then the wagon glows, then the answer builds itself', demo('Game', '&level=3'), async (table) => {
  const { page } = table;
  const { order } = await remember(table);
  const hint = page.getByRole('button', { name: 'Hint' }).first();
  await hint.click();
  await page.waitForSelector('[data-layer="model"][data-move="in"]');
  await isOpen(table);
  await hint.click();
  equal('the wagon that glows', await page.locator('.train-slot[data-glow]').getAttribute('data-choice'), order[0]);
  await hint.click();
  await page.waitForFunction((count) => document.querySelectorAll('[data-layer="ours"] [data-target] [data-piece]').length === count, order.length);
  for (const [place, id] of order.entries()) equal(`place ${place}`, await table.whereIs(id), `place-${place}`);
  equal('nothing is reported', (await reports(table)).filter((line) => !line.startsWith('ignored')), []);
});

check('whoever asks for the answer before the train has left sees it as well', demo('Neighbours', '&level=3&reveal=1'), async (table) => {
  await table.page.waitForFunction(() => document.querySelectorAll('[data-layer="ours"] [data-target] .train-wagon').length === 6 && !document.querySelector('.train-ghost'));
});

check('a pause while the train is away: nothing can be placed, and afterwards it goes on', demo('Game', '&level=1'), async (table) => {
  const { page } = table;
  const { order } = await remember(table);
  const pause = page.getByRole('button', { name: 'Pause' });
  await pause.click();
  await table.piece(order[0]).click();
  equal('placed during the pause', await stay(table), 0);
  await pause.click();
  await table.piece(order[0]).click();
  await table.settled();
  equal('placed after it', await stay(table), 1);
});

check('a pause while the train leaves and while it drives home: it waits, is silent, and goes on afterwards', demo('Game', '&level=1'), async (table) => {
  const { page } = table;
  const pause = page.getByRole('button', { name: 'Pause' });
  const names = await namesOf(table);
  const ids = await shedOf(table);
  // Both in one moment, because a busy computer needs longer for a click than the train for leaving.
  await page.evaluate(() => {
    document.querySelector('.train-signal').click();
    [...document.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Pause').click();
  });
  const { length } = await table.log();
  await page.waitForTimeout(1800);
  equal('the shed is still closed', await page.locator('.train-shed[data-open]').count(), 0);
  equal('what is heard meanwhile', (await table.log()).length, length);
  await pause.click();
  await isOpen(table);
  for (const name of names) {
    await table.piece(ids[name]).evaluate((piece) => piece.click());
  }
  await pause.evaluate((button) => button.click());
  await page.waitForTimeout(2500);
  equal('complete during the pause', (await reports(table)).filter((line) => line === 'complete').length, 0);
  await pause.click();
  await reported(table, 'complete');
});

check('a hint while the train leaves brings it back at once', demo('Game', '&level=2'), async (table) => {
  const { page } = table;
  await page.evaluate(() => {
    document.querySelector('.train-signal').click();
    [...document.querySelectorAll('button')].find((button) => button.getAttribute('aria-label') === 'Hint').click();
  });
  await page.waitForSelector('[data-layer="model"][data-move="in"]');
  await isOpen(table);
});

check('a window that turns keeps everything where it is', demo('Pictures', '&level=3'), async (table) => {
  const { page } = table;
  const { order } = await remember(table);
  await table.piece(order[0]).click();
  await table.settled();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => document.querySelectorAll('.train-rails .train-row').length > 1);
  equal('the first wagon', await table.whereIs(order[0]), 'place-0');
  const { width, height } = await table.piece(order[1]).boundingBox();
  truthy(`big enough: ${width} × ${height}`, width >= 56 && height >= 52);
});

await runChecks();
