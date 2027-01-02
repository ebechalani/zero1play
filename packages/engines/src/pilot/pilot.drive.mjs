// Plays the three worlds in a real browser: with keys, with fingers, with a mouse, and with nothing but the arrows of the help.
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const at = (name, more = '') => `demo=engines/pilot/pilot&name=${name}${more}`;
const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const has = async (table, line) => (await table.log()).includes(line);
const mark = (page, name) => page.evaluate((name) => document.querySelector('.pi-stage').dataset[name] ?? null, name);
const button = (page, control) => page.locator(`.pi-button[data-control="${control}"]`);

/** Does what the arrows say until the round is won. Propeller buttons are pressed, all the others are held. */
async function follow(page, { presses = [], seconds = 150, startWith = 'up' } = {}) {
  await page.evaluate(
    async ({ KEYS, presses, seconds, startWith }) => {
      const stage = document.querySelector('.pi-stage');
      const light = document.querySelector('.z1-harness-top button');
      const send = (type, key) => window.dispatchEvent(new KeyboardEvent(type, { key, code: key, bubbles: true, cancelable: true }));
      const until = performance.now() + seconds * 1000;
      let down = null;
      let pressed = 0;
      while (stage.dataset.phase !== 'arrived' && performance.now() < until) {
        if (stage.dataset.advice === undefined) light.click();
        const advice = stage.dataset.phase === 'waiting' && !stage.dataset.advice ? startWith : stage.dataset.advice;
        const want = presses.includes(advice) || !KEYS[advice] ? null : advice;
        if (want !== down) {
          if (down) send('keyup', KEYS[down]);
          if (want) send('keydown', KEYS[want]);
          down = want;
        }
        if (presses.includes(advice) && performance.now() - pressed > 500) {
          send('keydown', KEYS[advice]);
          send('keyup', KEYS[advice]);
          pressed = performance.now();
        }
        await new Promise((done) => setTimeout(done, 40));
      }
      if (down) send('keyup', KEYS[down]);
    },
    { KEYS, presses, seconds, startWith },
  );
  equal('the flight', await mark(page, 'phase'), 'arrived');
}
const won = (page) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'), null, { timeout: 20_000 });

check('land: the arrows lead to a soft landing, level 1', at('Game'), async (table) => {
  await follow(table.page);
  await won(table.page);
  for (const question of ['arrive', 'soft', 'no-bump']) truthy(`no good word for ${question}`, await has(table, `attempt ${question}: correct`));
  equal('complete', (await table.log()).filter((line) => line === 'complete').length, 1);
});
check('land: the arrows lead to a moving place on the Earth, level 3', at('Game', '&level=3&round=3'), async ({ page }) => {
  await follow(page);
  await won(page);
});
check('land: too fast bounces, laughs and goes on', at('Game'), async (table) => {
  const { page } = table;
  // One short press lets it go, and then nobody brakes.
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.laugh === '1', null, { timeout: 60_000 });
  truthy('the bump was not told', await has(table, 'attempt no-bump: retry'));
  equal('the mood', await mark(page, 'mood'), 'worry');
  await follow(page);
  await won(page);
});
check('land: two fingers hold two buttons at once, and no menu opens', at('Game', '&level=2'), async ({ page, at, touch }) => {
  const [left, up] = [await at(button(page, 'left')), await at(button(page, 'up'))];
  await page.evaluate(() => {
    window.menus = 0;
    window.addEventListener('contextmenu', (event) => (window.menus += event.defaultPrevented ? 0 : 1));
  });
  await touch('touchStart', { ...left, id: 0 });
  await touch('touchStart', { ...left, id: 0 }, { ...up, id: 1 });
  equal('held', (await mark(page, 'held')).split(' ').sort(), ['left', 'up']);
  await page.waitForTimeout(900);
  // A finger that slips off still holds.
  await touch('touchMove', { x: left.x, y: left.y - 160, id: 0 }, { ...up, id: 1 });
  equal('held after slipping', (await mark(page, 'held')).split(' ').sort(), ['left', 'up']);
  await touch('touchEnd', { ...up, id: 1 });
  await touch('touchEnd');
  equal('held at the end', await mark(page, 'held'), '');
  await button(page, 'up').dispatchEvent('contextmenu', { bubbles: true, cancelable: true });
  equal('menus', await page.evaluate(() => window.menus), 0);
}, { hasTouch: true, viewport: { width: 844, height: 390 } });
check('land: whoever never lets go of the flame is told to let go', at('Game'), async ({ page }) => {
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.advice === 'rest', null, { timeout: 40_000 });
  await page.keyboard.up('ArrowUp');
});
check('land: a mouse holds and lets go, and Tab with Enter does the same', at('Game'), async ({ page, at }) => {
  const { x, y } = await at(button(page, 'up'));
  await page.mouse.move(x, y);
  await page.mouse.down();
  equal('held', await mark(page, 'held'), 'up');
  await page.mouse.up();
  equal('held after', await mark(page, 'held'), '');
  await button(page, 'up').focus();
  await page.keyboard.down('Enter');
  equal('held with Enter', await mark(page, 'held'), 'up');
  await page.keyboard.up('Enter');
  equal('let go', await mark(page, 'held'), '');
});
check('land: a pause stops everything and lets go of the buttons', at('Game'), async ({ page }) => {
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const place = () => page.evaluate(() => document.querySelector('.pi-ship').closest('.pi-thing').style.transform);
  const before = await place();
  equal('held', await mark(page, 'held'), '');
  await page.waitForTimeout(500);
  equal('the ship', await place(), before);
});

check('land: a menu stops everything that moves, and the sentence at the end is heard to its end afterwards', at('Game', '&speed=0.6'), async (table) => {
  const { page } = table;
  const menu = () => page.getByRole('button', { name: 'Pause', exact: true }).click();
  const moving = () => page.evaluate(() => document.querySelector('.pi-stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
  await page.waitForFunction(() => document.querySelector('.pi-stage').getAnimations({ subtree: true }).some((a) => a.playState === 'running'));
  await menu();
  await page.waitForSelector('.pi-stage[data-still]');
  equal('moving behind the menu', await moving(), 0);
  await menu();
  await follow(page);
  await page.waitForSelector('.pi-fact');
  await menu();
  const told = (await table.log()).length;
  await page.waitForTimeout(6000);
  equal('said behind the menu', (await table.log()).slice(told), []);
  await menu();
  await won(page);
  const fact = await page.evaluate(() => [...document.querySelectorAll('.z1-harness-log li')].map((line) => line.textContent).slice(-3));
  truthy(`the sentence was not said again: ${fact}`, fact.some((line) => line.startsWith('say "')));
});
check('land: a rough landing is an arrival too, and is told before the mistake that could be one too many', at('Game', '&speed=0.5'), async (table) => {
  // Just fast enough to stand without being soft: the flame burns only while the face is worried.
  await table.page.evaluate(async () => {
    const stage = document.querySelector('.pi-stage');
    const send = (type) => window.dispatchEvent(new KeyboardEvent(type, { key: 'ArrowUp', code: 'ArrowUp', bubbles: true, cancelable: true }));
    send('keydown');
    send('keyup');
    for (let isDown = false; stage.dataset.phase !== 'arrived'; await new Promise(requestAnimationFrame)) {
      const isWanted = stage.dataset.mood === 'worry' && stage.dataset.laugh !== '1';
      if (isWanted !== isDown) send(isWanted ? 'keydown' : 'keyup');
      isDown = isWanted;
    }
  });
  await won(table.page);
  const log = (await table.log()).filter((line) => /^(solved|attempt|announce)/.test(line));
  truthy(`it landed too softly, or bumped too often, to try this: ${log.join(', ')}`, log.includes('attempt soft: retry') && log.filter((line) => line.startsWith('announce "Boing')).length < 2);
  truthy(`the player heard of the mistake first: ${log.join(', ')}`, log.indexOf('solved') < log.indexOf('attempt soft: retry') && log.includes('attempt arrive: correct'));
});
check('land: whoever only bumps gets the help without asking', at('Game'), async ({ page }) => {
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.advice !== undefined, null, { timeout: 90_000 });
});

check('planets: the arrows lead past three planets', at('Planets', '&level=3'), async ({ page }) => {
  await follow(page, { startWith: 'up' });
  await won(page);
});
check('planets: upright, it flies upwards and is steered left and right', at('Planets', '&level=2'), async ({ page }) => {
  equal('buttons', await page.locator('.pi-button').evaluateAll((all) => all.map(({ dataset }) => dataset.control)), ['left', 'right']);
  await follow(page, { startWith: 'left' });
  await won(page);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });
check('planets: nobody arrives without steering, but nobody is lost', at('Planets'), async ({ page }) => {
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction(() => document.querySelector('.pi-stage').hasAttribute('data-beam'), null, { timeout: 60_000 });
  await follow(page);
});

check('submarine: up and down are enough at level 1', at('Submarine'), async (table) => {
  await follow(table.page, { startWith: 'down' });
  await won(table.page);
  equal('left behind', await table.page.locator('.pi-find:not([data-taken])').count(), 0);
});
check('submarine: a bubble shows what was missed, and at the closed gate the help comes by itself', at('Submarine', '&level=2'), async ({ page }) => {
  // High up and at full speed it passes everything that lies below.
  await page.keyboard.down('ArrowUp');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.pi-compass[data-to="left"]', { timeout: 30_000 });
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.advice === 'left', null, { timeout: 40_000 });
  await page.keyboard.up('ArrowUp');
  await follow(page, { presses: ['left', 'right'], startWith: 'right', seconds: 400 });
  await won(page);
});
check('submarine: propeller, cave and whale at level 3', at('Submarine', '&level=3&round=1'), async ({ page }) => {
  await follow(page, { presses: ['left', 'right'], startWith: 'right', seconds: 400 });
  await won(page);
});
check('submarine: Space turns the rudder, the arrows the propeller', at('Submarine', '&level=3'), async ({ page }) => {
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.speed === '2');
  // The key for it comes after the two for the propeller, so it may need one more picture.
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.rudder === '-1');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('.pi-stage').dataset.speed === '-1');
});

await runChecks();
