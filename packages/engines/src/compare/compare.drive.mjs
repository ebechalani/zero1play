// Plays all three ways of comparing in a real browser: node packages/engines/src/compare/compare.drive.mjs
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, rest = '') => `demo=engines/compare/compare&name=${name}${rest}`;
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true };

const lines = async (table, word) => (await table.log()).filter((line) => line.startsWith(word));
const completed = (table) => table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent.startsWith('complete')), null, { timeout: 30_000 });
const western = (text) => text.replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));

/* ---------- Room ---------- */

for (const [width, height] of [[360, 560], [390, 844], [740, 340], [820, 1180], [1024, 768], [1920, 1080]]) {
  check(`everything fits on ${width} x ${height}`, demo('Game'), async ({ page }) => {
    for (const [name, level] of [['Game', 3], ['Sign', 3], ['Even', 1], ['Even', 3]]) {
      await page.goto(page.url().replace(/[?].*/, `?${demo(name, `&level=${level}&bare=1&round=1&reduced=1`)}`));
      await page.locator('.cmp-tray, .cmp-door').first().waitFor();
      await page.waitForTimeout(700);
      const flaws = await page.evaluate(() => {
        const stage = document.querySelector('.cmp-stage').getBoundingClientRect();
        const boxes = [...document.querySelectorAll('.cmp-stage button, .cmp-crowd-home')].map((element) => ({ name: element.className, box: element.getBoundingClientRect() }));
        const outside = boxes.filter(({ box }) => box.left < stage.left - 1 || box.top < stage.top - 1 || box.right > stage.right + 1 || box.bottom > stage.bottom + 1);
        const covered = boxes.flatMap(({ name, box: a }, i) => boxes.slice(i + 1).filter(({ box: b }) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1).map((other) => `${name} + ${other.name}`));
        const small = boxes.filter(({ name, box }) => name !== 'cmp-board' && Math.min(box.width, box.height) < 62);
        return [...outside.map(({ name }) => `outside: ${name}`), ...covered, ...small.map(({ name }) => `small: ${name}`)];
      });
      equal(`${name} ${level}`, flaws.join(', '), '');
    }
  }, { viewport: { width, height } });
}

/* ---------- Groups ---------- */

/** How many things really lie on both trays, and which answer that makes. */
const groups = (page) =>
  page.evaluate(() => {
    const [left, right] = ['left', 'right'].map((side) => document.querySelectorAll(`.cmp-tray[data-side="${side}"] .cmp-thing`).length);
    const wantsMore = document.querySelector('.cmp-board').dataset.ask === 'more';
    return left === right ? 'same' : left > right === wantsMore ? 'left' : 'right';
  });
const answerTo = (page, answer) => page.locator(`[data-answer="${answer}"]`);

check('groups: the wrong tray shows who has no partner, and then the right one with a mouse', demo('Game', '&round=1'), async (table) => {
  const { page } = table;
  const answer = await groups(page);
  await answerTo(page, answer === 'left' ? 'right' : 'left').click();
  await page.locator('.cmp-partners path').first().waitFor();
  truthy('nobody is left over', (await page.locator('.cmp-thing[data-alone]').count()) > 0);
  await answerTo(page, answer).click();
  await answerTo(page, answer).click();
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 2);
  equal('shown numbers', await page.locator('.cmp-badge[data-shown]').count(), 2);
});
for (const round of [1, 2, 3]) {
  check(`groups: level 3 with a finger on a phone, round ${round}`, demo('Game', `&level=3&lang=ar&numerals=arabic&round=${round}`), async (table) => {
    await table.tap(answerTo(table.page, await groups(table.page)));
    await completed(table);
    equal('attempts', (await lines(table, 'attempt')).length, 1);
  }, PHONE);
}
check('groups: with keys only', demo('Game', '&level=2&round=1&lang=fr'), async (table) => {
  const { page } = table;
  const answer = await groups(page);
  await answerTo(page, 'left').focus();
  for (let i = 0; i < 3 && (await page.evaluate(() => document.activeElement.dataset.answer)) !== answer; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await completed(table);
});
check('groups: the second hint points at the truth, and nothing happens in a pause', demo('Game', '&level=2&round=2&hint=2&paused=1'), async (table) => {
  const { page } = table;
  const answer = await groups(page);
  equal('glows', await page.locator('[data-look="hint"]').getAttribute('data-answer'), answer);
  await answerTo(page, answer).click({ force: true });
  await page.waitForTimeout(300);
  equal('attempts', (await lines(table, 'attempt')).length, 0);
});

/* ---------- The sign ---------- */

const NAMES = { '-1': 'less', 0: 'equal', 1: 'greater' };
const KEYS = { less: '<', equal: '=', greater: '>' };
const worth = (text) => {
  const [a, sign, b] = western(text).replace(/[,٫]/g, '.').split(' ');
  return sign === '+' ? +a + +b : sign === '−' ? a - b : sign === '×' ? a * b : +a;
};
const relation = async (page) => {
  const [a, b] = (await page.locator('.cmp-number').allTextContents()).map(worth);
  return NAMES[Math.sign(Math.round((a - b) * 100))];
};
const choice = (page, name) => page.locator(`.cmp-choice[data-relation="${name}"]`);

check('sign: two wrong ones bring the line, and then the right one with a mouse', demo('Sign', '&level=2&round=1'), async (table) => {
  const { page } = table;
  const right = await relation(page);
  for (const wrong of Object.keys(KEYS).filter((name) => name !== right)) {
    await Promise.all([page.locator(`.cmp-mouth .cmp-creature[data-pose="${wrong}"]`).waitFor(), choice(page, wrong).click()]);
  }
  await page.locator('.cmp-line').waitFor();
  await choice(page, right).click();
  await completed(table);
  equal('the mouth', await page.locator('.cmp-mouth .cmp-creature').getAttribute('data-pose'), right);
});
for (const [name, rest] of [['Sign', '&level=1&round=2'], ['Sign', '&level=3&round=6'], ['Sums', '&level=2&round=5&lang=fr'], ['Decimals', '&level=3&round=5&lang=ar&numerals=arabic']]) {
  check(`sign: ${name}${rest} with the sign on the keyboard`, demo(name, rest), async (table) => {
    await table.page.keyboard.press(KEYS[await relation(table.page)]);
    await completed(table);
  });
}
check('sign: with a finger on a phone, and a touch on a number reads it', demo('Sign', '&level=3&round=4&lang=ar'), async (table) => {
  const { page } = table;
  await table.tap(page.locator('.cmp-card').first());
  await table.tap(choice(page, await relation(page)));
  await completed(table);
  truthy('nothing was said', (await lines(table, 'say')).length > 1);
}, PHONE);
check('sign: the second hint points at the truth', demo('Sign', '&level=3&round=5&hint=2'), async ({ page }) => {
  equal('glows', await page.locator('.cmp-choice[data-look="hint"]').getAttribute('data-relation'), await relation(page));
});

/* ---------- Even and odd ---------- */

const waiting = async (page) => Number(western(await page.locator('.cmp-mat > .cmp-badge, .cmp-roller > b').first().textContent()));
const doorFor = (number) => (number % 2 === 0 ? 'even' : 'odd');
/** Goes on when the next number is there, or none is left. */
const nextAfter = (page, left) => page.waitForFunction((left) => document.querySelectorAll('.cmp-chips > b').length >= left, left);

check('doors: a whole round with a mouse, and everybody walks', demo('Even', '&round=1'), async (table) => {
  const { page } = table;
  for (let i = 1; i <= 4; i++) {
    const number = await waiting(page);
    equal('things', await page.locator('.cmp-mat .cmp-thing').count(), number);
    if (i === 1) {
      await page.locator(`.cmp-door[data-door="${doorFor(number + 1)}"]`).click();
      await page.locator('.cmp-mat .cmp-pair, .cmp-mat [data-alone]').first().waitFor();
    }
    await page.locator(`.cmp-door[data-door="${doorFor(number)}"]`).click();
    await nextAfter(page, i);
  }
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 5);
});
check('doors: dragged with a mouse, first to the wrong door and home again', demo('Even', '&level=2'), async (table) => {
  const { page } = table;
  for (let i = 1; i <= 6; i++) {
    const number = await waiting(page);
    if (i === 1) {
      await table.mouse(await table.at(table.piece('number')), await table.at(table.target(doorFor(number + 1))));
      await table.settled();
      truthy('it did not go home', (await table.offset('number')) < 2);
    }
    await page.waitForTimeout(500);
    await table.mouse(await table.at(table.piece('number')), await table.at(table.target(doorFor(number))));
    await nextAfter(page, i);
  }
  await completed(table);
});
check('doors: with a finger on a phone, dragged and tapped in turn', demo('Even', '&level=3&lang=ar&round=1'), async (table) => {
  const { page } = table;
  for (let i = 1; i <= 8; i++) {
    const door = doorFor(await waiting(page));
    await page.waitForTimeout(500);
    if (i % 2) await table.swipe(await table.at(table.piece('number')), await table.at(table.target(door)));
    else await table.tap(page.locator(`.cmp-door[data-door="${door}"]`));
    await nextAfter(page, i);
  }
  await completed(table);
  equal('attempts', (await lines(table, 'attempt')).length, 8);
}, PHONE);
check('doors: with keys only, and the next number has the focus', demo('Even', '&level=2&reduced=1&lang=fr'), async (table) => {
  const { page } = table;
  await table.piece('number').focus();
  for (let i = 1; i <= 6; i++) {
    const door = doorFor(await waiting(page));
    equal('focus', await table.focused(), 'piece number');
    await page.keyboard.press('Enter');
    for (let k = 0; k < 6 && (await table.focused()) !== `place ${door}`; k++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await nextAfter(page, i);
  }
  await completed(table);
});
check('doors: ten quick taps count once', demo('Even', '&round=2'), async (table) => {
  const { page } = table;
  const door = page.locator(`.cmp-door[data-door="${doorFor(await waiting(page))}"]`);
  for (let i = 0; i < 10; i++) await door.dispatchEvent('click');
  equal('attempts', (await lines(table, 'attempt')).length, 1);
});
check('doors: the last digit helps, and the second hint points at the right door', demo('Even', '&level=3&hint=2'), async ({ page }) => {
  const number = await waiting(page);
  equal('dots', await page.locator('.cmp-unit-dots svg').count(), number % 10);
  equal('glows', await page.locator('.cmp-door[data-look="hint"]').getAttribute('data-door'), doorFor(number));
});
const tool = (table, name) => table.page.locator(`.z1-harness-tool[aria-label="${name}"]`).first();

check('doors: a shown solution sends in all of them before the player goes on, also at half speed', demo('Even', '&level=3&speed=0.5'), async (table) => {
  const { page } = table;
  await page.locator('.cmp-roller').waitFor();
  const start = Date.now();
  await tool(table, 'Show answer').click();
  await page.locator('.cmp-door[data-open]').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('.cmp-chips > b').length === 8, null, { timeout: 15_000 });
  const took = Date.now() - start;
  truthy(`it took ${took} ms`, took < 6800);
  truthy('nothing was said', (await lines(table, 'say')).length > 0);
});
check('doors: whoever is on the way stands still while a menu is open', demo('Even', '&level=1&speed=0.5'), async (table) => {
  const { page } = table;
  await page.locator(`.cmp-door[data-door="${doorFor(await waiting(page))}"]`).click();
  await tool(table, 'Pause').click();
  await page.waitForTimeout(3500);
  equal('went in', await page.locator('.cmp-chips > b').count(), 0);
  await tool(table, 'Pause').click();
  await nextAfter(page, 1);
});
check('doors: the glowing door helps with one number, not with those after it', demo('Even', '&level=2&hint=2'), async ({ page }) => {
  const glows = page.locator('.cmp-door[data-look="hint"]');
  equal('glows', await glows.count(), 1);
  // It moves, and a careful mouse would wait for it to stop.
  await glows.click({ force: true });
  await nextAfter(page, 1);
  equal('glows for the next', await glows.count(), 0);
  equal('dots for the next', await page.locator('.cmp-units').count(), 1);
});
check('groups and signs: a shown solution is read out', demo('Game'), async (table) => {
  const { page } = table;
  for (const name of ['Game', 'Sign']) {
    await page.goto(page.url().replace(/[?].*/, `?${demo(name)}`));
    await page.locator('.cmp-tray').first().waitFor();
    const before = (await lines(table, 'say')).length;
    await tool(table, 'Show answer').click();
    await page.locator('.cmp-board[data-found]').waitFor();
    await page.waitForTimeout(200);
    truthy(`${name}: nothing was said`, (await lines(table, 'say')).length > before);
  }
});
await runChecks();
