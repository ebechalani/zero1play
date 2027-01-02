// Joins dots in a real browser, with a mouse, a finger and keys.
//   node packages/engines/src/dots/dots.drive.mjs          everything
//   node packages/engines/src/dots/dots.drive.mjs finger   only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, picture, more = '') => `demo=engines/dots/dots&name=${name}&picture=${picture}${more}`;
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };
const DONE = ['solved', 'complete'];

const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about).catch(async () => {
    throw new Error(`waited in vain until ${what}. The log: ${(await table.log()).join(' | ')}`);
  });
const logged = (table, line) => until(table, `the log says "${line}"`, (line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line));
const beads = (table) => table.page.evaluate(() => [...document.querySelectorAll('.dt-bead')].map((bead) => {
  const { left, top, width, height } = bead.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, place: bead.dataset.place, isGlowing: 'glowing' in bead.dataset };
}));
const joined = async (table) => (await beads(table)).filter(({ place }) => place !== 'open').length;
/** Asks for the name in the same moment, because the next picture follows by itself. */
const isShown = (table, name) => until(table, `the picture appears: ${name}`, (name) => document.querySelector('.dt-board').dataset.shown && document.querySelector('.dt-name')?.textContent === name, name);

check('a mouse clicks dot after dot', demo('Game', 'house'), async (table) => {
  for (const { x, y } of await beads(table)) await table.page.mouse.click(x, y);
  await isShown(table, 'house');
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt part-1: correct', ...DONE]);
});

check('one long stroke of a finger', demo('Game', 'castle', '&level=3'), async (table) => {
  const all = await beads(table);
  await table.touch('touchStart', all[0]);
  for (const dot of all.slice(1)) await table.touch('touchMove', dot);
  await table.touch('touchEnd');
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt part-1: correct', 'attempt part-2: correct', 'attempt part-3: correct', 'attempt part-4: correct', 'attempt part-5: correct', ...DONE]);
}, PHONE);

check('a finger taps beside the dots on a phone', demo('Game', 'cat', '&level=2'), async (table) => {
  // Small fingers do not hit the middle.
  for (const { x, y } of await beads(table)) {
    await table.touch('touchStart', { x: x + 11, y: y - 9 });
    await table.touch('touchEnd');
  }
  await logged(table, 'complete');
}, PHONE);

check('a wrong dot shakes, stays open and is told once', demo('Game', 'house'), async (table) => {
  const all = await beads(table);
  await table.page.mouse.click(all[0].x, all[0].y);
  await table.page.mouse.click(all[3].x, all[3].y);
  await until(table, 'the dot shakes', () => document.querySelectorAll('.dt-bead')[3].dataset.state === 'retry');
  equal('joined dots', await joined(table), 1);
  truthy('the right dot is told at once', !(await beads(table))[1].isGlowing);
  equal('the reports', await reports(table), ['attempt part-1: retry']);
});

check('a stroke passes over later dots without a mistake', demo('Game', 'star'), async (table) => {
  const all = await beads(table);
  // From 1 over 4 and 3 to 2.
  await table.page.mouse.move(all[0].x, all[0].y);
  await table.page.mouse.down();
  for (const i of [3, 2, 1]) await table.page.mouse.move(all[i].x, all[i].y, { steps: 6 });
  await table.page.mouse.up();
  await until(table, 'the second dot is joined', () => document.querySelectorAll('.dt-bead')[1].dataset.place !== 'open');
  equal('joined dots', await joined(table), 2);
  equal('the reports', await reports(table), []);
});

check('keys: arrows and Enter, and typed numbers', demo('Game', 'tree', '&level=2'), async (table) => {
  await table.page.locator('.dt-bead[tabindex="0"]').focus();
  await table.page.keyboard.press('Enter');
  // The second dot lies to the right and below the first one.
  await table.page.keyboard.press('ArrowRight');
  await table.page.keyboard.press('Enter');
  equal('joined dots', await joined(table), 2);
  for (const key of '34567891011') await table.page.keyboard.press(key);
  await logged(table, 'complete');
});

check('the keys of the alphabet, and letters of a child who reads Arabic', demo('Letters', 'fish', '&lang=ar'), async (table) => {
  // The browser that is driven here has no Arabic keyboard.
  for (const key of 'أبتثجحخدذ') await table.page.evaluate((key) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })), key);
  await logged(table, 'complete');
});

check('without numbers one glowing dot leads to the next, and nothing is wrong', demo('Next', 'star'), async (table) => {
  const all = await beads(table);
  await table.page.mouse.click(all[2].x, all[2].y);
  equal('the reports', await reports(table), []);
  await table.page.locator('.dt-bead[tabindex="0"]').focus();
  for (let i = 0; i < 5; i++) {
    equal('the glowing dot', (await beads(table)).findIndex(({ isGlowing }) => isGlowing), i);
    await table.page.keyboard.press('Enter');
  }
  await logged(table, 'complete');
});

check('the first hint lights up the area, until its dot is joined', demo('Game', 'fish'), async (table) => {
  await table.page.keyboard.press('1');
  await table.page.locator('.z1-harness-top button').first().click();
  await until(table, 'the area glows', () => document.querySelector('.dt-area'));
  truthy('the dot is told at once', !(await beads(table))[1].isGlowing);
  await table.page.keyboard.press('2');
  await until(table, 'the light goes out', () => !document.querySelector('.dt-area'));
});
check('a hint before the first dot helps with the second one too', demo('Game', 'fish', '&hint=1'), async (table) => {
  await until(table, 'the area glows', () => document.querySelector('.dt-area'));
  await table.page.keyboard.press('1');
  await until(table, 'the area of the second dot glows', () => document.querySelector('.dt-area') && document.querySelectorAll('.dt-bead')[0].dataset.place === 'last');
  await table.page.keyboard.press('2');
  await until(table, 'the light goes out', () => !document.querySelector('.dt-area'));
});
check('three wrong dots light up the area by themselves', demo('Game', 'fish'), async (table) => {
  await table.page.keyboard.press('1');
  for (const key of '58') await table.page.keyboard.press(key);
  truthy('the light comes too early', !(await table.page.$('.dt-area')));
  await table.page.keyboard.press('6');
  await until(table, 'the area glows', () => document.querySelector('.dt-area'));
  await table.page.keyboard.press('2');
  await until(table, 'the light goes out', () => !document.querySelector('.dt-area'));
});
check('the second hint leads over the next three dots, and then the child goes on alone', demo('Game', 'fish', '&hint=2'), async (table) => {
  for (let i = 0; i < 3; i++) {
    truthy(`dot ${i + 1} does not glow`, (await beads(table))[i].isGlowing);
    await table.page.keyboard.press(`${i + 1}`);
  }
  equal('dots that glow', (await beads(table)).filter(({ isGlowing }) => isGlowing).length, 0);
});
check('both hints are said aloud', demo('Steps', 'fish', '&level=1'), async (table) => {
  const help = table.page.locator('.z1-harness-top button').first();
  await help.click();
  await logged(table, 'say "Touch the dot that glows!"');
  const all = await beads(table);
  await table.page.mouse.click(all[0].x, all[0].y);
  await help.click();
  await until(table, 'the next number is said', () => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => /^say "Now comes \d+\. Look for the glow!"$/.test(textContent)));
});
check('a wrong dot is named, and after three of them the voice asks the question', demo('Game', 'fish'), async (table) => {
  await table.page.keyboard.press('1');
  for (const key of '586') await table.page.keyboard.press(key);
  await logged(table, 'say "Which number comes after 1?"');
});

check('the solution joins everything and reports nothing', demo('Game', 'dinosaur', '&level=3&reveal=1'), async (table) => {
  await isShown(table, 'dinosaur');
  equal('the reports', await reports(table), []);
});

check('the solution goes on from the dots of the child, slowly, and says what it is', demo('Game', 'fish'), async (table) => {
  for (const key of '1234') await table.page.keyboard.press(key);
  const start = Date.now();
  for (let i = 0; i < 3; i++) await table.page.locator('.z1-harness-top button').first().click();
  await until(table, 'the solution begins', () => document.querySelectorAll('.dt-bead:not([data-place="open"])').length > 4);
  await isShown(table, 'fish');
  truthy('nobody can follow so quickly', Date.now() - start > 2000);
  await logged(table, 'say "fish"');
});

check('behind an open menu the solution stands still', demo('Game', 'dinosaur', '&level=3&reveal=1'), async (table) => {
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await until(table, 'the solution begins', () => document.querySelectorAll('.dt-bead:not([data-place="open"])').length > 2);
  await pause.click();
  const before = await joined(table);
  await table.page.waitForTimeout(2500);
  equal('joined dots', await joined(table), before);
  await pause.click();
  await isShown(table, 'dinosaur');
});

check('behind an open menu the picture waits, and nobody says its name', demo('Game', 'house', '&speed=0.2'), async (table) => {
  const pause = table.page.getByRole('button', { name: 'Pause' });
  for (const key of '1234') await table.page.keyboard.press(key);
  // Both in one moment, however busy the computer is.
  await pause.evaluate((button) => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
    button.click();
  });
  equal('joined dots', await joined(table), 5);
  await table.page.waitForTimeout(3500);
  truthy('the picture came behind the menu', !(await table.page.$('.dt-board[data-shown]')));
  await pause.click();
  await isShown(table, 'house');
  await logged(table, 'say "house"');
});

check('a menu takes the line out of the hand', demo('Game', 'house'), async (table) => {
  const [first] = await beads(table);
  await table.page.mouse.move(first.x, first.y);
  await table.page.mouse.down();
  await table.page.mouse.move(first.x + 30, first.y + 40, { steps: 3 });
  const hangs = () => table.page.evaluate(() => document.querySelector('.dt-rubber').style.visibility === 'visible');
  truthy('no line hangs on the finger', await hangs());
  await table.page.getByRole('button', { name: 'Pause' }).evaluate((button) => button.click());
  await until(table, 'the line is gone', () => document.querySelector('.dt-rubber').style.visibility !== 'visible');
  await table.page.getByRole('button', { name: 'Pause' }).evaluate((button) => button.click());
  await table.page.mouse.move(first.x + 60, first.y + 80, { steps: 3 });
  truthy('the line is back without a touch', !(await hangs()));
  await table.page.mouse.up();
});

check('nothing answers during a pause', demo('Game', 'house', '&paused=1'), async (table) => {
  const [{ x, y }] = await beads(table);
  await table.page.mouse.click(x, y);
  await table.page.keyboard.press('1');
  equal('joined dots', await joined(table), 0);
});

check('calm: the picture simply appears', demo('Game', 'house', '&reduced=1'), async (table) => {
  for (const { x, y } of await beads(table)) await table.page.mouse.click(x, y);
  await isShown(table, 'house');
  await table.page.mouse.click(...(await table.page.evaluate(() => { const { left, top, width, height } = document.querySelector('.dt-board').getBoundingClientRect(); return [left + width / 2, top + height / 2]; })));
  await logged(table, 'complete');
  equal('things that move', await table.page.evaluate(() => document.querySelector('.dt-board').getAnimations({ subtree: true }).filter(({ playState, animationName }) => playState === 'running' && animationName).length), 0);
});

check('two fingers and a window that turns in the middle', demo('Game', 'heart'), async (table) => {
  const all = await beads(table);
  // The second child taps while the line of the first one hangs on a finger.
  await table.touch('touchStart', all[0]);
  await table.touch('touchEnd');
  await table.page.mouse.move(all[0].x, all[0].y);
  await table.page.mouse.down();
  await table.page.mouse.move(all[0].x + 30, all[0].y + 30);
  await table.touch('touchStart', all[1]);
  await table.touch('touchEnd');
  await table.page.mouse.up();
  equal('joined dots', await joined(table), 2);
  await table.page.setViewportSize({ width: 844, height: 390 });
  await table.page.waitForTimeout(500);
  for (const { x, y } of (await beads(table)).slice(2)) await table.page.mouse.click(x, y);
  await logged(table, 'complete');
  equal('the reports', await reports(table), ['attempt part-1: correct', ...DONE]);
}, PHONE);

await runChecks();
