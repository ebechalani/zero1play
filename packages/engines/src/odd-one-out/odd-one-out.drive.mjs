// Plays the game with a mouse, with fingers and with keys only.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, query = '') => `demo=engines/odd-one-out/odd-one-out&name=${name}${query}`;
const tool = ({ page }, name) => page.locator('.z1-harness-bar').getByRole('button', { name, exact: true });
const tile = ({ page }, id) => page.locator(`[data-thing="${id}"] button`);
const ids = ({ page }) => page.evaluate(() => [...document.querySelectorAll('[data-thing]')].map(({ dataset }) => dataset.thing));
const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const complete = ({ page }, count) => page.waitForFunction((count) => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('complete')).length >= count, count);
const ready = ({ page }) => page.waitForFunction(() => document.querySelector('.odd-stage[data-phase="ask"] [data-thing]') && document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState === 'finished'));
/** In this demo only these two are strangers. */
const isStranger = (id) => id === 'fish' || id === 'sun';
const sentence = ({ page }) => page.locator('.odd-reason').textContent();

/** Touches one after the other until the right one is found. Returns how many it took. */
async function search(table, press) {
  for (const [i, id] of (await ids(table)).entries()) {
    await press(id);
    if ((await reports(table)).at(-1)?.includes(': correct')) return i + 1;
  }
  throw new Error('No thing was right.');
}

check('with a mouse: a mistake, the right one, and the sentence for a mix that nobody can explain', demo('Strangers', '&speed=2'), async (table) => {
  const all = await ids(table);
  const [odd, wrong] = [all.find(isStranger), all.find((id) => !isStranger(id))];
  equal('strangers', all.filter(isStranger).length, 1);
  await Promise.all([table.page.waitForSelector(`[data-thing="${wrong}"] [data-state="retry"]`), tile(table, wrong).click()]);
  // An impatient double tap.
  const { x, y } = await table.at(tile(table, odd));
  await table.page.mouse.click(x, y, { clickCount: 2 });
  await table.page.waitForSelector('.odd-stage[data-phase="together"]');
  equal('sentence', await sentence(table), 'These belong together.');
  // The round is over for everybody.
  await tile(table, wrong).click({ force: true });
  await complete(table, 1);
  const lines = await reports(table);
  equal('kinds of reports', lines.map((line) => line.split(' ')[0]), ['attempt', 'attempt', 'complete']);
  truthy('First a mistake, then it was right.', lines[0].includes('retry') && lines[1].includes('correct'));
});

for (const [name, level] of [['Pictures', 1], ['Figures', 1], ['Figures', 3]]) {
  check(`one round with fingers on a phone in Arabic: ${name} ${level}`, demo(name, `&lang=ar&speed=2&level=${level}`), async (table) => {
    await search(table, (id) => table.tap(tile(table, id)));
    await table.page.waitForSelector('.odd-stage[data-phase="together"]');
    truthy('Everybody hears why.', (await sentence(table)).length > 5);
    await complete(table, 1);
    equal('ends', (await reports(table)).filter((line) => line.startsWith('complete')).length, 1);
  }, { hasTouch: true, viewport: { width: 390, height: 844 } });
}

check('only with keys, two rounds', demo('Figures', '&speed=2&level=2'), async (table) => {
  const { keyboard } = table.page;
  const focused = () => table.page.evaluate(() => document.activeElement.closest('[data-thing]')?.dataset.thing);
  const [first] = await ids(table);
  for (let i = 0; i < 20 && (await focused()) !== first; i++) await keyboard.press('Tab');
  equal('focus', await focused(), first);
  for (const round of [1, 2]) {
    await search(table, async (id) => {
      for (let i = 0; i < 6 && (await focused()) !== id; i++) await keyboard.press('Tab');
      await keyboard.press(round === 1 ? 'Enter' : 'Space');
    });
    await complete(table, round);
    await ready(table);
    equal(`focus after round ${round}`, await focused(), 'figure-0');
  }
  await keyboard.press('ArrowRight');
  equal('focus after an arrow', await focused(), 'figure-1');
});

check('the hints: a sign, then one of the others steps aside and does nothing any more', demo('Strangers'), async (table) => {
  await tool(table, 'Hint').click();
  await table.page.waitForSelector('.odd-sign');
  equal('things aside', await table.page.locator('[data-mood="aside"]').count(), 0);
  await tool(table, 'Hint').click();
  const aside = await table.page.locator('[data-mood="aside"]').getAttribute('data-thing');
  truthy('The answer stays.', !isStranger(aside));
  await tile(table, aside).click({ force: true });
  equal('reports', await reports(table), []);
});

check('the solution shows everything and waits', demo('Figures', '&reveal=1&speed=4'), async (table) => {
  await table.page.waitForSelector('.odd-reason');
  await table.page.waitForTimeout(1500);
  equal('the odd one is still there', await table.page.locator('.odd-stage').getAttribute('data-phase'), 'together');
});

check('in a pause nothing happens', demo('Strangers', '&speed=2'), async (table) => {
  const odd = (await ids(table)).find(isStranger);
  await tool(table, 'Pause').click();
  await tile(table, odd).click({ force: true });
  equal('reports', await reports(table), []);
  await tool(table, 'Pause').click();
  await tile(table, odd).click();
  await complete(table, 1);
});

check('a pause in the middle of the end: everything waits, and goes on afterwards', demo('Strangers', '&speed=2'), async (table) => {
  const { page } = table;
  await tile(table, (await ids(table)).find(isStranger)).click();
  await tool(table, 'Pause').click();
  const phase = () => page.locator('.odd-stage').getAttribute('data-phase');
  const before = await phase();
  await page.waitForTimeout(2500);
  equal('the round waits', await phase(), before);
  equal('nothing is over', (await table.log()).filter((line) => line.startsWith('complete')).length, 0);
  await tool(table, 'Pause').click();
  await complete(table, 1);
});

check('sounds: one after the other, again with the button, and silence after the answer', demo('Sounds', '&speed=2'), async (table) => {
  const played = async () => (await table.log()).filter((line) => line.startsWith('playSound')).length;
  await table.page.keyboard.press('Shift');
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('playSound')).length >= 4);
  await table.page.waitForFunction(() => !document.querySelector('.odd-place[data-mood="heard"]'));
  equal('sounds', await played(), 4);
  await table.page.locator('.odd-speaker').click();
  await table.page.waitForSelector('.odd-place[data-mood="heard"]');
  await search(table, (id) => tile(table, id).click());
  const after = await played();
  await complete(table, 1);
  truthy('Nothing begins after the answer.', (await played()) <= after);
});

await runChecks();
