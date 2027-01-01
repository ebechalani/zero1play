// Builds towers in a real browser, with a mouse, a finger and keys.
//   node packages/engines/src/tower/tower.drive.mjs          everything
//   node packages/engines/src/tower/tower.drive.mjs finger   only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/tower/tower&name=${name}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about, { polling: 50 }).catch(async () => {
    throw new Error(`waited in vain until ${what}. The log: ${(await table.log()).join(' | ')}`);
  });
const logged = (table, line) => until(table, `the log says "${line}"`, (line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete|ignored)/.test(line));
/** That it is solved comes first. Otherwise a teacher's limit of tries takes the round away again when there were too many moves. */
const SOLVED = (few = 'correct') => ['solved', 'attempt tower: correct', `attempt few moves: ${few}`, 'solved', 'complete'];

/** Which rings each stick says it has, from the top to the bottom. */
const sticks = ({ page }) => page.evaluate(() => [...document.querySelectorAll('.tw-pole')].map((pole) => pole.ariaLabel.replace(/^[^:]*: /, '').replaceAll('the ', '').replaceAll(' ring', '').replace(/, size \d/g, '')));
const pole = ({ page }, i) => page.locator('.tw-pole').nth(i);
const at = async (table, i, high = 0.8) => {
  const { x, y, width, height } = await pole(table, i).boundingBox();
  return { x: x + width / 2, y: y + height * high };
};
/** Every ring lies still. A flight has several parts, and a busy computer shows few pictures: so real pictures count, not time. */
const settled = ({ page }) => page.evaluate(async () => {
  const picture = () => new Promise(requestAnimationFrame);
  const halves = [...document.querySelectorAll('.tw-ring')];
  const flies = () => halves.some((half) => half.getAnimations().some((animation) => animation.playState !== 'finished'));
  const places = () => halves.map((half) => getComputedStyle(half).transform).join();
  const end = performance.now() + 15_000;
  for (let before = '', same = 0; same < 4; ) {
    if (performance.now() > end) throw new Error('the rings never come to rest');
    await picture();
    const now = places();
    same = now === before && !flies() ? same + 1 : 0;
    before = now;
  }
});
const ringAt = ({ page }, ring) => page.evaluate((ring) => {
  const stage = document.querySelector('.tw-stage').getBoundingClientRect();
  const { m41, m42 } = new DOMMatrix(getComputedStyle(document.querySelector(`[data-ring="${ring}"]`)).transform);
  return { x: stage.left + m41, y: stage.top + m42 };
}, ring);

check('the mouse carries rings to the same tower', demo('Three'), async (table) => {
  equal('at the beginning', await sticks(table), ['red, purple', 'green', 'empty']);
  await table.mouse(await at(table, 0), await at(table, 1, 0.3));
  await settled(table);
  equal('after one move', await sticks(table), ['purple', 'red, green', 'empty']);
  const [ring, stick] = [await ringAt(table, 0), await at(table, 1)];
  truthy(`the red ring is at ${ring.x} and not at ${stick.x}`, Math.abs(ring.x - stick.x) < 2);
  await table.mouse(await at(table, 0), await at(table, 1, 0.3));
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED());
});

check('a finger taps a stick and then another one', demo('Two'), async (table) => {
  for (const [from, to] of [[0, 1], [0, 2], [1, 2]]) {
    await table.tap(pole(table, from));
    await table.tap(pole(table, to));
  }
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED());
  truthy('nobody said how good that was', (await table.log()).some((line) => line.startsWith('say "Only 3 moves!')));
}, PHONE);

check('a finger pulls a ring', demo('Two'), async (table) => {
  await table.swipe(await at(table, 0), await at(table, 1, 0.5));
  await settled(table);
  equal('after one move', await sticks(table), ['purple', 'red', 'empty']);
}, PHONE);

check('keys only: arrows and Enter', demo('Two'), async (table) => {
  const press = async (...keys) => {
    for (const key of keys) await table.page.keyboard.press(key);
  };
  await press('ArrowRight', 'Enter', 'ArrowRight', 'Enter');
  equal('after one move', await sticks(table), ['purple', 'red', 'empty']);
  await press('ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowDown');
  equal('after two moves', await sticks(table), ['empty', 'red', 'purple']);
  await press('ArrowLeft', ' ', 'ArrowRight', ' ');
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED());
});

check('keys only: digits, and back', demo('Two'), async (table) => {
  for (const key of ['1', '2', 'Backspace']) await table.page.keyboard.press(key);
  equal('after going back', await sticks(table), ['red, purple', 'empty', 'empty']);
  for (const key of ['1', '2', '1', '3', '2', '3']) await table.page.keyboard.press(key);
  await logged(table, 'complete');
});

check('a big ring slips off a small one and goes home, and nothing is counted', demo('Two'), async (table) => {
  await pole(table, 0).click();
  await pole(table, 1).click();
  await pole(table, 0).click();
  await pole(table, 1).click();
  await logged(table, 'announce "Whoops! A big ring slips off a small one."');
  await until(table, 'the ring laughs', () => document.querySelector('[data-ring="6"] .tw-face').dataset.mood === 'happy');
  await settled(table);
  equal('the sticks', await sticks(table), ['purple', 'red', 'empty']);
  const [ring, stick] = [await ringAt(table, 6), await at(table, 0)];
  truthy('the ring is not at home', Math.abs(ring.x - stick.x) < 2);
  equal('the counter', await table.page.locator('.tw-count b').textContent(), '1');
  equal('the reports', await reports(table), []);
});

check('ten quick taps do no harm', demo('Five'), async (table) => {
  for (let i = 0; i < 12; i++) await table.tap(pole(table, [0, 1, 0, 2, 1, 1, 2, 0][i % 8]));
  await settled(table);
  await table.page.waitForTimeout(400);
  const all = (await sticks(table)).join(', ').split(', ').filter((name) => name !== 'empty').sort();
  equal('the rings', all, ['blue', 'green', 'purple', 'red', 'yellow']);
}, PHONE);

check('the model sings its scale from the bottom to the top', demo('Three'), async (table) => {
  await table.page.locator('.tw-model').click();
  await until(table, 'three notes were played', () => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent.startsWith('note')).length === 3);
  equal('the sticks', await sticks(table), ['red, purple', 'green', 'empty']);
});

check('one move back, and from the beginning', demo('Five'), async (table) => {
  const count = () => table.page.locator('.tw-count b').textContent();
  for (const i of [0, 2, 0, 1, 2, 1]) await pole(table, i).click();
  equal('three moves', await count(), '3');
  await table.page.getByRole('button', { name: 'One move back' }).click();
  equal('two moves', await count(), '2');
  equal('the red ring is back', (await sticks(table))[2], 'red');
  await table.page.locator('.tw-tool').last().click();
  equal('no moves', await count(), '0');
  await settled(table);
  equal('all rings', (await sticks(table))[0], 'red, yellow, green, blue, purple');
});

check('hints show the ring, then the way, and the solution plays the rest', demo('Two'), async (table) => {
  const help = table.page.locator('.z1-harness-top button');
  await help.click();
  await logged(table, 'announce "Try this one: the red ring, size 1"');
  equal('no way yet', await table.page.locator('.tw-dot').count(), 0);
  await help.click();
  truthy('nobody shows the way', (await table.page.locator('.tw-dot').count()) > 4);
  await pole(table, 0).click();
  await pole(table, 1).click();
  equal('the hint has gone', await table.page.locator('.tw-dot').count(), 0);
  await help.click();
  await until(table, 'the tower stands at the flag', () => document.querySelectorAll('.tw-pole')[2].ariaLabel.includes('red ring, size 1, the purple'));
  await table.page.waitForTimeout(600);
  equal('the reports', await reports(table), []);
});

check('many moves are fine, and a riddle tells of fewer', demo('Three'), async (table) => {
  // Four too many, on the first level only the first ones are forgiven.
  for (const i of [0, 2, 2, 0, 0, 2, 2, 0, 0, 2, 2, 1, 0, 1]) await pole(table, i).click();
  await logged(table, 'complete');
  equal('the reports', await reports(table), SOLVED('retry'));
});

check('a menu that opens puts the ring back', demo('Two'), async (table) => {
  await pole(table, 0).click();
  await pause(table);
  await until(table, 'nothing is in hand', () => !document.querySelector('[data-mark="held"]'));
  await pole(table, 1).click({ force: true });
  equal('the sticks', await sticks(table), ['red, purple', 'empty', 'empty']);
  // It waits in the air like everything else, and flies home when the game goes on.
  await table.page.getByRole('button', { name: 'Go on' }).or(table.page.getByRole('button', { name: 'Pause' })).first().click();
  await settled(table);
  const [ring, stick] = [await ringAt(table, 0), await at(table, 0)];
  truthy('the ring is not at home', Math.abs(ring.x - stick.x) < 2);
});

check('calm mode: rings are at their place at once', demo('Two', '&reduced=1'), async (table) => {
  await pole(table, 0).click();
  await pole(table, 2).click();
  const [ring, stick] = [await ringAt(table, 0), await at(table, 2)];
  truthy('the ring still flies', Math.abs(ring.x - stick.x) < 2);
});

check('the window turns while a ring is in hand', demo('Five'), async (table) => {
  await pole(table, 0).click();
  await table.page.setViewportSize({ width: 390, height: 844 });
  await table.page.waitForTimeout(400);
  await settled(table);
  const [ring, stick] = [await ringAt(table, 0), await at(table, 0, 0.1)];
  truthy('the ring floats elsewhere', Math.abs(ring.x - stick.x) < 2 && ring.y < stick.y + 60);
  await pole(table, 1).click();
  equal('the sticks', (await sticks(table))[1], 'red');
});

const rests = (table) => table.page.evaluate(() => new Promise((resolve) => {
  const lines = () => document.querySelectorAll('.z1-harness-log li').length;
  const before = lines();
  setTimeout(() => resolve(lines() - before), 1200);
}));
const pause = (table) => table.page.getByRole('button', { name: 'Pause' }).click();

check('a menu stops the last ring and its song, and both go on afterwards', demo('Two'), async (table) => {
  for (const i of [0, 1, 0, 2, 1, 2]) await pole(table, i).click();
  await pause(table);
  equal('lines while the menu is open', await rests(table), 0);
  equal('the reports', await reports(table), SOLVED().slice(0, 4));
  await table.page.getByRole('button', { name: 'Go on' }).or(table.page.getByRole('button', { name: 'Pause' })).first().click();
  await logged(table, 'complete');
});

check('a hint for the ring that is in hand shows where it goes', demo('Two'), async (table) => {
  await pole(table, 0).click();
  await table.page.locator('.z1-harness-top button').click();
  await logged(table, 'announce "the red ring, size 1: to pole 2"');
  truthy('nobody shows the way', (await table.page.locator('.tw-dot').count()) > 4);
});

for (const speed of [1, 0.5]) {
  check(`the longest solution is over in time at speed ${speed}`, demo('Five', `&speed=${speed}&reveal=1`), async (table) => {
    const start = Date.now();
    await until(table, 'the tower stands', () => document.querySelectorAll('.tw-pole')[2].ariaLabel.split('ring').length === 6);
    await settled(table);
    truthy(`it took ${Date.now() - start} ms`, Date.now() - start < 7000);
    equal('moves', await table.page.locator('.tw-count b').textContent(), '31');
    equal('the reports', await reports(table), []);
  });
}

await runChecks();
