import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '', speed = 4) => `demo=engines/memory/memory&name=${name}&speed=${speed}${more}`;

const cardAt = ({ page }, key) => page.locator(`[data-card="${key}"]`);
const click = (card) => card.click();
const tool = ({ page }, name) => page.getByRole('button', { name }).first();
/** What lies on the table: the keys of all cards in their order, and of those that are open. */
const keysOf = ({ page }, which = '.mem-card') => page.evaluate((which) => [...document.querySelectorAll(which)].map((card) => card.dataset.card), which);
const openOnes = (table) => keysOf(table, '.mem-card[data-open]');
/** Every thing once, in the order in which they lie on the table. */
const idsOf = async (table) => [...new Set((await keysOf(table)).map((key) => key.split(':')[0]))];
const timesOf = async ({ log }, line) => (await log()).filter((other) => other.includes(line)).length;
const attempts = async ({ log }) => (await log()).filter((line) => line.startsWith('attempt') || line.startsWith('ignored')).map((line) => line.replace(/ \(.*/, ''));

const until = ({ page, log }, what, value) =>
  page.waitForFunction(what, value, { polling: 50 }).catch(async () => {
    throw new Error(`waited in vain for ${JSON.stringify(value) ?? what}. The last words were: ${(await log()).slice(-3).join(' | ')}`);
  });
const untilOpen = (table, count) => until(table, (count) => document.querySelectorAll('.mem-card[data-open]').length === count, count);
const untilLogged = (table, line, times = 1) =>
  until(table, ([line, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent.includes(line)).length >= times, [line, times]);

/** Ends the look at the beginning. */
const start = async (table) => {
  await table.page.locator('.mem-table').click({ position: { x: 3, y: 3 } });
  await untilOpen(table, 0);
};
/** Finds pairs, all or some of them, and looks at what was reported: every pair once, all of them right, and the end once. */
async function solve(table, press, ids) {
  const wanted = ids ?? (await idsOf(table));
  const before = (await attempts(table)).length;
  for (const id of wanted) {
    await press(cardAt(table, `${id}:a`));
    await press(cardAt(table, `${id}:b`));
  }
  await untilLogged(table, 'complete');
  equal('reports', (await attempts(table)).slice(before), wanted.map((id) => `attempt ${id}: correct`));
  equal('complete', await timesOf(table, 'complete'), 1);
}

check('Pictures: a mouse finds all pairs, and the next look ends by itself', demo('Pictures'), async (table) => {
  // Whoever is in a hurry taps twice on the button that opens the game. The second tap must not end the look.
  const isTouched = await table.page.evaluate(async () => {
    document.querySelector('[aria-label="Start again"]').click();
    await new Promise(requestAnimationFrame);
    const { x, y, width, height } = document.querySelector('.mem-table').getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2).closest('.mem-table') !== null;
  });
  equal('a table without cards can be touched', isTouched, false);
  await start(table);
  // Counted before the end of the round, because on a busy computer the next look may be over at once.
  const looks = await timesOf(table, 'The cards are closed now');
  await solve(table, click);
  const before = await attempts(table);
  await untilLogged(table, 'The cards are closed now', looks + 1);
  await untilOpen(table, 0);
  equal('reports', await attempts(table), before);
});

check('Shadows: exploring is no mistake, but forgetting is one', demo('Shadows'), async (table) => {
  const [first, second] = await idsOf(table);
  await start(table);
  await cardAt(table, `${first}:a`).click();
  await cardAt(table, `${second}:a`).click();
  await untilLogged(table, 'Two different cards');
  await untilOpen(table, 0);
  equal('reports', await attempts(table), []);
  await cardAt(table, `${first}:b`).click();
  await cardAt(table, `${second}:a`).click();
  await untilLogged(table, 'retry');
  equal('reports', await attempts(table), [`attempt ${first}: retry`]);
  await solve(table, click);
});

check('Flags have the same shadow, and each of them is right', demo('ShadowsAlike'), async (table) => {
  // On a busy computer the pictures may come later than the first click.
  await until(table, () => document.querySelectorAll('.mem-side[data-side="front"] .z1-picture[data-ready]').length === 6);
  await cardAt(table, 'flag-france:a').click();
  await cardAt(table, 'flag-italy:b').click();
  await untilLogged(table, 'correct');
  await cardAt(table, 'flag-france:b').click();
  await cardAt(table, 'flag-italy:a').click();
  await untilLogged(table, 'correct', 2);
  equal('reports', await attempts(table), ['attempt flag-france: correct', 'attempt flag-italy: correct']);
  await cardAt(table, 'sun:a').click();
  await cardAt(table, 'sun:b').click();
  await untilLogged(table, 'complete');
});

for (const [lang, next] of [['en', 'ArrowRight'], ['ar', 'ArrowLeft']])
  check(`Words: only keys, ${lang}`, demo('Words', `&lang=${lang}`), async (table) => {
    const { page } = table;
    await start(table);
    const keys = await keysOf(table);
    await cardAt(table, keys[0]).focus();
    await page.keyboard.press(next);
    equal('the next card', await page.evaluate(() => document.activeElement.dataset.card), keys[1]);
    await page.keyboard.press('ArrowDown');
    truthy('the row below was not reached', keys.indexOf(await page.evaluate(() => document.activeElement.dataset.card)) > 2);
    const names = await page.evaluate(() => [...document.querySelectorAll('.mem-card')].map((card) => card.getAttribute('aria-label')));
    truthy(`a closed card tells its name: ${names[0]}`, new Set(names.map((name) => name.replace(/\d/, ''))).size === 1);
    await solve(table, async (card) => {
      await card.focus();
      await page.keyboard.press(lang === 'en' ? 'Enter' : 'Space');
    });
  });

check('24 cards and fast fingers', demo('Many'), async (table) => {
  const [first, second, ...others] = await idsOf(table);
  const middleOf = (key) => table.at(cardAt(table, key));
  await start(table);
  // One that slips a little.
  const { x, y } = await middleOf(`${first}:a`);
  await table.swipe({ x: x - 15, y }, { x: x + 15, y });
  await untilOpen(table, 1);
  await table.tap(cardAt(table, `${first}:b`));
  await untilLogged(table, `attempt ${first}: correct`);
  // A found card says its name, but not twice for one touch.
  const names = await timesOf(table, `sayResource ${first}`);
  await table.tap(cardAt(table, `${first}:a`));
  await untilLogged(table, `sayResource ${first}`, names + 1);
  // Two at the same moment.
  const fingers = [await middleOf(`${second}:a`), await middleOf(`${second}:b`)].map((point, id) => ({ ...point, id }));
  await table.touch('touchStart', fingers[0]);
  await table.touch('touchStart', ...fingers);
  await table.touch('touchEnd', fingers[1]);
  await table.touch('touchEnd');
  await untilLogged(table, `attempt ${second}: correct`);
  equal('names', await timesOf(table, `sayResource ${first}`), names + 1);
  await solve(table, (card) => table.tap(card), others);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('two taps, a dark scene, and nothing moves', demo('Space', '&tap=1&level=2&reduced=1'), async (table) => {
  await start(table);
  const [first] = await keysOf(table);
  const moving = await table.page.evaluate(async (key) => {
    document.querySelector(`[data-card="${key}"]`).click();
    await new Promise(requestAnimationFrame);
    // A calm movement takes one millisecond.
    return document.getAnimations().filter(({ effect }) => effect.target.closest('.mem-table') && effect.getTiming().duration > 1).length;
  }, first);
  equal('movements', moving, 0);
  equal('open', await openOnes(table), [first]);
  await solve(table, click);
});

check('a tap ends the look, and a third card does not have to wait', demo('Pictures', '', 0.25), async (table) => {
  const [first, second] = await idsOf(table);
  // Whatever is touched stays open, and the game begins with it.
  await cardAt(table, `${first}:a`).click();
  await untilOpen(table, 1);
  equal('open', await openOnes(table), [`${first}:a`]);
  // All within one moment, long before the cards have turned.
  await table.page.evaluate((keys) => keys.forEach((key) => document.querySelector(`[data-card="${key}"]`).click()), [`${second}:a`, `${second}:b`, `${second}:a`, `${second}:a`]);
  await untilLogged(table, `attempt ${second}: correct`);
  equal('reports', await attempts(table), [`attempt ${second}: correct`]);
  equal('open', (await openOnes(table)).sort(), [`${second}:a`, `${second}:b`]);
});

check('no look at the start, and a pause stops everything', demo('Few'), async (table) => {
  const [first] = await idsOf(table);
  equal('open', await openOnes(table), []);
  await tool(table, 'Pause').click();
  await cardAt(table, `${first}:a`).click();
  equal('open during a pause', await openOnes(table), []);
  await tool(table, 'Pause').click();
  await solve(table, click);
});

check('a lost picture shows its name', demo('Nothing'), async (table) => {
  await start(table);
  equal('the name', await table.page.locator('.z1-picture-lost').textContent(), 'cow');
  await solve(table, click);
});

check('hints narrow down, then show the pair', demo('Many', '&hint=1'), async (table) => {
  await start(table);
  // "Look for the glow", says the friend, so something has to glow.
  await until(table, () => document.querySelectorAll('.mem-card:not([data-quiet])').length === 4);
  equal('glowing cards', (await keysOf(table, '.mem-card[data-state="hint"]')).sort(), (await keysOf(table, '.mem-card:not([data-quiet])')).sort());
  await tool(table, 'Hint').click();
  // They show themselves for a moment only, but go on glowing.
  await untilLogged(table, '. Card ');
  await untilOpen(table, 0);
  const wanted = await keysOf(table, '.mem-card[data-state="hint"]');
  equal('glowing cards', wanted.length, 2);
  for (const key of wanted) await cardAt(table, key).click();
  await untilLogged(table, ': correct');
  await until(table, () => !document.querySelector('.mem-card[data-quiet]'));
});

check('the solution counts the pairs and takes no answers', demo('Shadows', '&level=2&hint=2'), async (table) => {
  const ids = await idsOf(table);
  await start(table);
  // Whoever asks for a third hint sees everything.
  await tool(table, 'Hint').click();
  await untilOpen(table, ids.length * 2);
  // It points at every pair.
  for (const id of ids) await until(table, (keys) => [...document.querySelectorAll('.mem-card[data-near]')].map((card) => card.dataset.card).sort().join() === keys, `${id}:a,${id}:b`);
  const numbers = await table.page.evaluate(() => [...document.querySelectorAll('.mem-card')].map((card) => [card.dataset.card.split(':')[0], card.querySelector('.mem-pair').textContent]));
  for (const id of ids) equal(`numbers of ${id}`, new Set(numbers.filter(([other]) => other === id).map(([, number]) => number)).size, 1);
  equal('different numbers', new Set(numbers.map(([, number]) => number)).size, ids.length);
  await cardAt(table, `${ids[0]}:a`).click();
  await cardAt(table, `${ids[0]}:b`).click();
  equal('reports', await attempts(table), []);
});

// At the usual pace, so that a busy computer sees the card before it lies down again.
check('another screen in the middle of the game', demo('Words', '&level=2', 1), async (table) => {
  await start(table);
  const [first] = await idsOf(table);
  const card = cardAt(table, `${first}:a`);
  await card.click();
  await table.page.setViewportSize({ width: 360, height: 560 });
  await until(table, () => {
    const room = document.querySelector('.mem-table').getBoundingClientRect();
    return [...document.querySelectorAll('.mem-card')].map((card) => card.getBoundingClientRect()).every(({ left, right, top, bottom }) => left >= room.left && right <= room.right && top >= room.top && bottom <= room.bottom);
  });
  equal('open', await openOnes(table), [`${first}:a`]);
  // From close by it hides others, so it lies down after a while. Another touch, and it comes back and says its name.
  await until(table, () => !document.querySelector('.mem-card[data-near]'));
  const names = await timesOf(table, `sayResource ${first}`);
  await card.click();
  await until(table, () => document.querySelectorAll('.mem-card[data-near]').length === 1);
  equal('names', await timesOf(table, `sayResource ${first}`), names + 1);
  await cardAt(table, `${first}:b`).click();
  await untilLogged(table, `attempt ${first}: correct`);
});

/* ---------- Sounds, letters, numbers and sums ---------- */

check('Sounds: a wave while it sounds, a sign afterwards, and a touch lets it sound again', demo('Sounds', '&level=1', 0.25), async (table) => {
  const [first] = await idsOf(table);
  const heard = () => timesOf(table, `playSound ${first}`);
  const card = cardAt(table, `${first}:a`);
  await table.page.evaluate((key) => document.querySelector(`[data-card="${key}"]`).click(), `${first}:a`);
  await untilLogged(table, `playSound ${first}`);
  await until(table, () => document.querySelectorAll('.mem-sound[data-sounding]').length === 1);
  await until(table, () => document.querySelectorAll('.mem-sound[data-sounding]').length === 0);
  equal('open', await openOnes(table), [`${first}:a`]);
  const before = await heard();
  await card.click();
  equal('heard', await heard(), before + 1);
  await cardAt(table, `${first}:b`).click();
  await untilLogged(table, `attempt ${first}: correct`);
});

check('Sounds: nothing moves by itself in calm mode', demo('Sounds', '&level=1&reduced=1', 0.25), async (table) => {
  const [first] = await keysOf(table);
  await cardAt(table, first).click();
  await until(table, () => document.querySelectorAll('.mem-sound[data-sounding]').length === 1);
  const moving = () => document.getAnimations().filter(({ effect, playState }) => playState === 'running' && effect.target.closest('.mem-table') && effect.getTiming().duration > 1).map(({ animationName }) => animationName);
  equal('movements', await table.page.evaluate(moving), []);
});

check('Sounds: instruments play their notes', demo('Sounds', '&level=2'), async (table) => {
  await solve(table, async (card) => table.page.evaluate((card) => card.click(), await card.elementHandle()));
  truthy('no note was heard', (await timesOf(table, 'note ')) >= 12);
});

for (const [name, lang] of [['Letters', 'ar'], ['Letters', 'en'], ['Quantity', 'fr'], ['Plus', 'ar'], ['Mixed', 'en']])
  check(`${name} in ${lang}: all pairs`, demo(name, `&lang=${lang}&level=2`), async (table) => {
    await start(table);
    await solve(table, click);
  });

/* ---------- Two at one table ---------- */

/** Which side has the turn, and how many pairs each of them has: first the ring, then the bar. */
const turnOf = ({ page }) => page.evaluate(() => document.querySelector('.mt-seat[data-turn]')?.dataset.side ?? null);
const scores = ({ page }) => page.evaluate(() => ['0', '1'].map((side) => Number(document.querySelector(`.mt-seat[data-side="${side}"] .mem-score`).textContent)));
const untilTurn = (table, side) => until(table, (side) => document.querySelector('.mt-seat[data-turn]')?.dataset.side === side, side);

// At the usual pace, so that a busy computer touches the open cards before they close.
check('two children: a pair gives another turn, two different cards do not', demo('WithFriend', '&level=2&tap=1', 1), async (table) => {
  const [first, second, third, fourth, ...others] = await idsOf(table);
  const pair = async (id) => {
    await cardAt(table, `${id}:a`).click();
    await cardAt(table, `${id}:b`).click();
    await untilLogged(table, 'A pair!', others.length + 4 - (await closedPairs()));
  };
  const closedPairs = async () => new Set((await keysOf(table, '.mem-card:not([data-open])')).map((key) => key.split(':')[0])).size;
  equal('who begins', await turnOf(table), '0');
  await pair(first);
  equal('scores', await scores(table), [1, 0]);
  equal('who goes on', await turnOf(table), '0');
  await cardAt(table, `${second}:a`).click();
  await cardAt(table, `${third}:a`).click();
  await untilTurn(table, '1');
  // Whoever touches an open card sends both back.
  await cardAt(table, `${second}:a`).click();
  await untilOpen(table, 2);
  await pair(fourth);
  equal('scores', await scores(table), [1, 1]);
  equal('who goes on', await turnOf(table), '1');
  for (const id of [second, third, ...others]) await pair(id);
  await untilLogged(table, 'complete');
  equal('scores', await scores(table), [1, others.length + 3]);
  equal('reports', await attempts(table), ['attempt played: correct', 'attempt not-lost: correct', 'attempt won: correct']);
  equal('complete', await timesOf(table, 'complete'), 1);
});

check('against the friend: it takes its turn, and nobody can play for it', demo('AgainstZero', '&level=2', 1), async (table) => {
  const [first, second, third] = await idsOf(table);
  await cardAt(table, `${first}:a`).click();
  await cardAt(table, `${second}:a`).click();
  await untilTurn(table, '1');
  await untilOpen(table, 0);
  await table.page.evaluate((key) => document.querySelector(`[data-card="${key}"]`).click(), `${third}:a`);
  equal('open', await openOnes(table), []);
  equal('it hops', await table.page.locator('.mt-seat[data-side="1"] .mt-figure[data-hop]').count(), 1);
  await untilOpen(table, 1);
  await untilOpen(table, 2);
  // A pause stops it, too.
  await untilTurn(table, '0');
  await tool(table, 'Hint').click();
  await until(table, () => document.querySelectorAll('.mem-card[data-quiet]').length > 0);
  await tool(table, 'Hint').click();
  await until(table, () => document.querySelectorAll('.mem-card[data-state="hint"]').length === 2);
  await tool(table, 'Pause').click();
  await table.page.waitForTimeout(300);
  equal('the turn', await turnOf(table), '0');
});

check('a lost match: once again, or go on', demo('FewForTwo', '&level=3', 8), async (table) => {
  /** The child never looks for pairs. */
  const lose = async () => {
    for (;;) {
      const state = await table.page.waitForFunction(() => {
        if (document.querySelector('.mt-another')) return 'lost';
        if (document.querySelector('.mt-says')) return 'over';
        return document.querySelector('.mt-side-child .mt-seat[data-turn]') && document.querySelectorAll('.mem-card:not([data-open])').length > 0 && document.querySelectorAll('.mem-core').length && 'turn';
      });
      const now = await state.jsonValue();
      if (now !== 'turn') return now;
      await table.page.evaluate(() => {
        const closed = [...document.querySelectorAll('.mem-card:not([data-open])')];
        const [a] = closed;
        a.click();
        closed.find((card) => card.dataset.card.split(':')[0] !== a.dataset.card.split(':')[0])?.click();
      });
      await table.page.waitForTimeout(150);
    }
  };
  equal('the end', await lose(), 'lost');
  equal('complete', await timesOf(table, 'complete'), 0);
  // Only a match that is not played again counts.
  equal('reports', await attempts(table), []);
  const before = await keysOf(table);
  await table.page.locator('.mt-another').click();
  await untilOpen(table, 0);
  equal('scores', await scores(table), [0, 0]);
  equal('the same cards', (await keysOf(table)).sort(), before.sort());
  equal('the focus', await table.page.evaluate(() => document.activeElement.classList.contains('mem-card')), true);
  const isLost = (await lose()) === 'lost';
  if (isLost) await tool(table, 'Go on').click();
  await untilLogged(table, 'complete');
  if (isLost) equal('reports', await attempts(table), ['attempt played: correct', 'attempt not-lost: retry', 'attempt won: retry']);
  equal('complete', await timesOf(table, 'complete'), 1);
});

check('a phone, fingers, Arabic, and another partner', demo('AgainstZero', '&level=3&lang=ar', 2), async (table) => {
  const room = await table.page.evaluate(() => {
    const cards = [...document.querySelectorAll('.mem-card')].map((card) => card.getBoundingClientRect());
    return { small: Math.min(...cards.map(({ width, height }) => Math.min(width, height))), out: cards.filter(({ left, right, bottom }) => left < 0 || right > innerWidth || bottom > innerHeight).length };
  });
  truthy(`cards are too small: ${room.small}`, room.small >= 48);
  equal('cards beyond the screen', room.out, 0);
  await table.tap(table.page.locator('.mt-switch'));
  const [first, second] = await idsOf(table);
  await table.tap(cardAt(table, `${first}:a`));
  await table.tap(cardAt(table, `${second}:a`));
  await untilTurn(table, '1');
  await untilOpen(table, 0);
  // Now it is a child who plays the other side.
  await table.tap(cardAt(table, `${first}:a`));
  await table.tap(cardAt(table, `${first}:b`));
  await until(table, () => document.querySelector('.mt-seat[data-side="1"] .mem-score').textContent.trim() !== '0');
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

await runChecks();
