// Plays the clock in a real browser: node packages/engines/src/clock/clock.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/clock/clock&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const lines = async (table, word) => (await table.log()).filter((line) => line.startsWith(word));
const completed = (table) => table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 30_000 });
const western = (text) => text.replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));

/** Minutes since twelve that the hands show. */
const shown = (page) =>
  page.evaluate(() => {
    const { style } = document.querySelector('.ck-clock');
    return Math.round((((parseFloat(style.getPropertyValue('--hour')) * 2) % 720) + 720) % 720);
  });
const timeOf = (text) => {
  const [hours, minutes] = western(text).split(':').map(Number);
  return (hours % 12) * 60 + minutes;
};
const tileOf = async (page, time) => {
  const labels = await page.locator('.ck-tile').evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label')));
  return page.locator('.ck-tile').nth(labels.findIndex((label) => (timeOf(label.split(',')[0]) === time)));
};
/** A place on the dial: degrees from the top, and the distance from the middle, where 100 is its edge. */
const place = async (page, degrees, distance) => {
  const { x, y, width } = await page.locator('.ck-clock').boundingBox();
  const unit = width / 266;
  const turn = (degrees * Math.PI) / 180;
  return { x: x + (133 + Math.sin(turn) * distance) * unit, y: y + (143 - Math.cos(turn) * distance) * unit };
};
/** Takes a hand and leads it around the middle. */
async function lead(table, from, to, distance, touch = false) {
  const { page } = table;
  const at = (degrees) => place(page, degrees, distance);
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 15));
  const start = await at(from);
  if (touch) await table.touch('touchStart', start);
  else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
  }
  for (let i = 1; i <= steps; i++) {
    const next = await at(from + ((to - from) * i) / steps);
    if (touch) await table.touch('touchMove', next);
    else await page.mouse.move(next.x, next.y);
  }
  if (touch) await table.touch('touchEnd');
  else await page.mouse.up();
  await page.waitForTimeout(500);
}
const asked = async (page) => timeOf(await page.locator('.ck-plate .ck-digits').textContent());
const done = (page) => page.locator('.ck-done');

/* ---------- Reading ---------- */

check('read: another time first, then the right one with a mouse', demo('Game'), async (table) => {
  const { page } = table;
  const time = await shown(page);
  const wrong = page.locator('.ck-tile').nth(((await page.locator('.ck-tile').evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label')))).findIndex((label) => timeOf(label) === time) + 1) % 3);
  await wrong.click();
  await page.locator('.ck-tile[data-state="retry"]').waitFor();
  await page.locator('.ck-clock').click();
  await (await tileOf(page, time)).click();
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 2);
});
check('read: with a finger on a phone, in Arabic digits', demo('Game', '&level=2&lang=ar&numerals=arabic&round=2'), async (table) => {
  const { page } = table;
  await table.tap(await tileOf(page, await shown(page)));
  await completed(table);
}, PHONE);
check('read: the digits are set with buttons, and a miss tells which part does not fit', demo('Game', '&level=3'), async (table) => {
  const { page } = table;
  const time = await shown(page);
  await done(page).click({ force: true });
  await page.locator('.ck-digital[data-wrong]').waitFor();
  equal('not complete', (await lines(table, 'complete')).length, 0);
  const isNight = (await page.locator('.ck-corner circle[fill="#FFF3B8"]').count()) > 3;
  const wheel = page.locator('.ck-value');
  const press = async (index, times) => {
    for (let i = 0; i < times; i++) await page.locator('.ck-stepper').nth(index).locator('.ck-turn').first().click();
  };
  await press(1, Math.floor((time % 60) / 10));
  await press(2, time % 10);
  await press(0, Math.floor(time / 60));
  if (isNight || Number(await wheel.first().getAttribute('aria-valuenow')) % 12 !== Math.floor(time / 60)) await press(0, 0);
  await done(page).click({ force: true });
  if ((await lines(table, 'complete')).length === 0 && (await page.locator('.ck-digital[data-wrong]').count()) > 0) {
    await press(0, 12);
    await done(page).click({ force: true });
  }
  await completed(table);
});
check('read: the digits are typed and set with keys only', demo('SetDigits', '&level=1&round=1'), async (table) => {
  const { page } = table;
  const time = await shown(page);
  await page.keyboard.press('ArrowUp');
  equal('focus', await page.evaluate(() => document.activeElement.className), 'ck-value');
  const say = async (hours) => page.keyboard.type(String(hours).padStart(2, '0'));
  await say(Math.floor(time / 60) + 12);
  await page.keyboard.press('Tab');
  await page.keyboard.type(String(time % 60));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  if ((await page.locator('.ck-digital[data-wrong]').count()) > 0) {
    await page.locator('.ck-value').first().focus();
    await page.waitForTimeout(1300);
    await say(Math.floor(time / 60));
    await page.keyboard.press('Enter');
  }
  await completed(table);
});

/* ---------- Turning ---------- */

check('set: the short hand is led around with a mouse, and the minutes stay', demo('Turn'), async (table) => {
  const { page } = table;
  equal('begins at', await shown(page), 0);
  const goal = await asked(page);
  await lead(table, 0, goal / 2, 34);
  equal('shows', await shown(page), goal);
  await done(page).click({ force: true });
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 2);
});
check('set: the long hand takes the short one along, with a finger on a phone', demo('Turn', '&level=2&round=1'), async (table) => {
  const { page } = table;
  const before = await shown(page);
  equal('begins at ten past ten', before, 610);
  await lead(table, 60, 60 + 360 + 90, 78, true);
  equal('an hour and a quarter later', await shown(page), (610 + 75) % 720);
  await lead(table, 150, 150 - 720, 78, true);
  equal('two hours back', await shown(page), 610 + 75 - 120);
}, PHONE);
check('set: a wrong time shakes its head, and buttons that are held go on', demo('Turn', '&level=1&round=3'), async (table) => {
  const { page } = table;
  const goal = await asked(page);
  await done(page).click({ force: true });
  equal('not complete', (await lines(table, 'complete')).length, 0);
  await page.locator('.ck-stepper[data-tone="minute"] .ck-turn').last().hover();
  await page.mouse.down();
  // As long as it takes: a busy computer goes on more slowly.
  for (let i = 0; i < 60 && (await shown(page)) < 90; i++) await page.waitForTimeout(100);
  await page.mouse.up();
  const held = await shown(page);
  truthy('several steps', held >= 90);
  await page.waitForTimeout(300);
  equal('it stops', await shown(page), held);
  for (let i = 0; i < 24 && (await shown(page)) !== goal; i++) await page.locator('.ck-stepper[data-tone="minute"] .ck-turn').last().click();
  equal('shows', await shown(page), goal);
  await done(page).click({ force: true });
  await completed(table);
});
check('set: with keys only, in Arabic', demo('Turn', '&level=2&round=2&lang=ar'), async (table) => {
  const { page } = table;
  const goal = await page.evaluate(() => document.querySelector('.ck-plate .ck-digits')?.textContent ?? null);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  equal('an hour later', await shown(page), 670);
  if (goal === null) return;
  const time = timeOf(goal);
  for (let i = 0; i < 12 && Math.floor((await shown(page)) / 60) !== Math.floor(time / 60); i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  for (let i = 0; i < 24 && (await shown(page)) !== time; i++) await page.keyboard.press((await shown(page)) > time ? 'ArrowDown' : 'ArrowUp');
  await page.keyboard.press('Enter');
  await completed(table);
});
check('set: hints show the ring and the place of the hands', demo('Turn', '&level=2&hint=2'), async (table) => {
  const { page } = table;
  equal('minutes on the ring', await page.locator('.ck-minute').count(), 12);
  equal('ghost', await page.locator('.ck-ghost').count(), 1);
  truthy('one hand asks', await page.locator('.ck-hand[data-calling]').count());
});
check('set: nothing moves while the game is paused, or when the answer is shown', demo('Turn', '&paused=1'), async (table) => {
  const { page } = table;
  await lead(table, 0, 90, 34);
  await page.locator('.ck-turn').first().click();
  await done(page).click({ force: true });
  equal('shows', await shown(page), 0);
  equal('attempts', (await lines(table, 'attempt')).length, 0);
});

check('set: a second finger and a turned screen do not disturb the hands', demo('Turn'), async (table) => {
  const { page } = table;
  const [one, two] = [await place(page, 0, 34), await place(page, 200, 70)];
  await table.touch('touchStart', { ...one, id: 0 });
  await table.touch('touchStart', { ...one, id: 0 }, { ...two, id: 1 });
  await table.touch('touchMove', { ...(await place(page, 20, 34)), id: 0 }, { ...(await place(page, 280, 70)), id: 1 });
  await table.touch('touchMove', { ...(await place(page, 60, 34)), id: 0 }, { ...(await place(page, 300, 70)), id: 1 });
  await table.touch('touchEnd');
  await page.waitForTimeout(500);
  equal('two o’clock', await shown(page), 120);
  await page.setViewportSize({ width: 500, height: 900 });
  await page.waitForTimeout(300);
  equal('still two o’clock', await shown(page), 120);
  await lead(table, 60, 120, 34);
  equal('four o’clock', await shown(page), 240);
}, { hasTouch: true });
check('set: many quick taps on the green button count once', demo('Turn'), async (table) => {
  const { page } = table;
  await lead(table, 0, (await asked(page)) / 2, 34);
  const { x, y } = await table.at(done(page));
  for (let i = 0; i < 6; i++) await page.mouse.click(x, y);
  await completed(table);
  await page.waitForTimeout(500);
  equal('attempts', (await lines(table, 'attempt')).length, 2);
  equal('complete', (await lines(table, 'complete')).length, 1);
});

/* ---------- Later ---------- */

/** Minutes that go by, from the cake: whole hours and a piece. */
const LENGTHS = { 'in five minutes': 5, 'in ten minutes': 10, 'in a quarter of an hour': 15, 'in twenty minutes': 20, 'in twenty-five minutes': 25, 'in half an hour': 30, 'in forty minutes': 40, 'in three quarters of an hour': 45, 'in an hour': 60, 'in two hours': 120 };
const goalOf = async (page) => ((await shown(page)) + LENGTHS[(await page.locator('.ck-bubble').textContent()).trim()]) % 720;

check('later: chosen with a tap, and the hands run on', demo('Later', '&level=1&round=3'), async (table) => {
  const { page } = table;
  const goal = await goalOf(page);
  await page.locator('.ck-bubble').click();
  await (await tileOf(page, goal)).click();
  equal('the hands show', await shown(page), goal);
  await page.locator('.ck-goal[data-over]').waitFor();
  await completed(table);
});
check('later: across the full hour, with keys only', demo('Later', '&level=3'), async (table) => {
  const { page } = table;
  const goal = await goalOf(page);
  const values = page.locator('.ck-value');
  await values.first().focus();
  const now = async (index) => Number(await values.nth(index).getAttribute('aria-valuenow'));
  for (const [index, wanted] of [[0, Math.floor(goal / 60)], [1, Math.floor((goal % 60) / 10)], [2, goal % 10]]) {
    for (let i = 0; i < 12 && (index === 0 ? (await now(0)) % 12 : await now(index)) !== wanted; i++) await page.keyboard.press('ArrowUp');
    if (index < 2) await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');
  await completed(table);
});
await runChecks();
