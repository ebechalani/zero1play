// Plays the pattern game in a real browser: node packages/engines/src/pattern/pattern.drive.mjs [words of a name]
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/pattern/pattern&name=${name}${more}`;
/** Two rings at the end of a row, and three beads to choose from. */
const TWO_RINGS = demo('Game', '&level=2');
/** Four rings somewhere in a row of ABCD, and five beads to choose from. */
const FOUR_RINGS = demo('MissingExtremes', '&level=3');
const FINGERS = { hasTouch: true, viewport: { width: 390, height: 844 } };

const attempts = async ({ log }) => (await log()).filter((line) => line.startsWith('attempt'));
const count = async ({ log }, line) => (await log()).filter((other) => other === line).length;

/** What is on the string: the name of every bead, and null for an empty ring. */
const row = ({ page }) =>
  page.evaluate(() => [...document.querySelectorAll('[data-bead]')].map((bead) => (bead.querySelector('.pattern-gap-button') ? null : bead.querySelector('[aria-label]').getAttribute('aria-label').replace(/^\S+ ?: /, ''))));
const ringNow = ({ page }) => page.evaluate(() => document.querySelector('[aria-current]')?.closest('[data-target]').dataset.target ?? null);
const isFull = (page, id) => page.waitForFunction((id) => document.querySelector(`[data-target="${id}"] [data-piece]`), id);
/** After the last bead the string sings, and then the next round comes, with empty rings again. But what was reported stays. */
const isSolved = (page) => page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].some((line) => line.textContent === 'complete'));
const isNextRound = (page) => page.waitForFunction(() => document.querySelectorAll('.pattern-gap:not([data-full])').length === 2);

/** The shortest rule that says the same as all beads that can be seen: their names until it begins again. */
function ruleOf(beads) {
  const rules = beads.map((_, i) => Array.from({ length: i + 1 }, (_, at) => beads.find((name, other) => name !== null && other % (i + 1) === at)));
  return rules.find((rule) => rule.every(Boolean) && beads.every((name, at) => name === null || name === rule[at % rule.length]));
}
/** Finds out what belongs into every ring. */
async function solution(table) {
  const beads = await row(table);
  const rule = ruleOf(beads);
  const ids = await table.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-choice] [data-piece]')].map((bead) => [bead.getAttribute('aria-label'), bead.dataset.piece])));
  return beads.flatMap((name, at) => (name === null ? { ring: `gap-${at}`, bead: ids[rule[at % rule.length]] } : []));
}
const wrongFor = (table, right) => table.page.evaluate((right) => [...document.querySelectorAll('[data-choice] [data-piece]')].map(({ dataset }) => dataset.piece).find((id) => id !== right), right);

/* ---------- Taps ---------- */

/** One bead after the other, as fast as a child can. The page does it itself, because every message to a busy browser takes its time. */
const tapQuickly = ({ page }, beads) =>
  page.evaluate(async (beads) => {
    for (const bead of beads) {
      document.querySelector(`[data-choice] [data-piece="${bead}"]`).click();
      await new Promise((done) => setTimeout(done, 60));
    }
  }, beads);

check('one tap for every ring', TWO_RINGS, async (table) => {
  const [first, second] = await solution(table);
  const wrong = await wrongFor(table, first.bead);
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await pause.click();
  await table.piece(first.bead).click({ force: true });
  equal('reports while the game is paused', await attempts(table), []);
  await pause.click();
  equal('the ring that waits', await ringNow(table), first.ring);
  await table.piece(wrong).click();
  await table.settled();
  truthy('a bead that does not fit is not home', (await table.offset(wrong)) < 1);
  equal('the ring that still waits', await ringNow(table), first.ring);
  // A trembling hand moves a little while it taps.
  await table.wobble(await table.at(table.piece(first.bead)));
  await isFull(table.page, first.ring);
  equal('the ring that waits next', await ringNow(table), second.ring);
  await table.settled();
  // The first of these ends the round. Whoever goes on tapping changes nothing any more.
  await tapQuickly(table, [second.bead, first.bead]);
  equal('complete before the string has sung', await count(table, 'complete'), 0);
  await isSolved(table.page);
  equal('reports', await attempts(table), [`attempt ${first.ring}: retry (${first.bead})`, ...[first, second].map(({ ring, bead }) => `attempt ${ring}: correct (${bead})`)]);
  equal('complete', await count(table, 'complete'), 1);
  await isNextRound(table.page);
});

/** Two taps within a blink. They say themselves when they happened, because a busy computer gets around to the second one much later. */
const tapTwice = (bead) => bead.evaluate((bead) => {
  const tap = (timeStamp) => bead.dispatchEvent(Object.defineProperty(new MouseEvent('click', { bubbles: true }), 'timeStamp', { value: timeStamp }));
  const now = performance.now();
  tap(now);
  return new Promise((done) => setTimeout(() => done(tap(now + 90))));
});

check('a double tap counts once', TWO_RINGS, async (table) => {
  const [{ ring, bead }] = await solution(table);
  await tapTwice(table.piece(await wrongFor(table, bead)));
  await table.settled();
  const miss = `attempt ${ring}: retry (${bead})`;
  equal('reports of a miss', await attempts(table), [miss]);
  // The next ring needs another bead, so the second tap is not about that one.
  await tapTwice(table.piece(bead));
  await table.settled();
  equal('reports', await attempts(table), [miss, `attempt ${ring}: correct (${bead})`]);
});

check('a quick hand fills all rings, from any of them on', FOUR_RINGS, async (table) => {
  const rings = await solution(table);
  await table.target(rings[2].ring).getByRole('button').click();
  equal('the ring that waits', await ringNow(table), rings[2].ring);
  const inTurn = [...rings.slice(2), ...rings.slice(0, 2)];
  await tapQuickly(table, inTurn.map(({ bead }) => bead));
  await isSolved(table.page);
  equal('reports', await attempts(table), inTurn.map(({ ring, bead }) => `attempt ${ring}: correct (${bead})`));
  equal('complete', await count(table, 'complete'), 1);
});

check('two taps are not needed in tap mode either', `${TWO_RINGS}&tap=1`, async (table) => {
  const [first, second] = await solution(table);
  await table.tap(table.piece(first.bead));
  await isFull(table.page, first.ring);
  await table.settled();
  await table.tap(table.piece(second.bead));
  await isSolved(table.page);
}, FINGERS);

/* ---------- Dragging ---------- */

check('a mouse drags to any ring', `${FOUR_RINGS}&lang=ar`, async (table) => {
  const rings = await solution(table);
  const last = rings.at(-1);
  await table.mouse(await table.at(table.piece(last.bead)), await table.at(table.target(last.ring)));
  await isFull(table.page, last.ring);
  equal('the ring that waits', await ringNow(table), rings[0].ring);
  await table.settled();
  // The wrong one, and then one beside everything.
  const wrong = await wrongFor(table, rings[1].bead);
  await table.mouse(await table.at(table.piece(wrong)), await table.at(table.target(rings[1].ring)));
  await table.settled();
  await table.mouse(await table.at(table.piece(wrong)), { x: 683, y: 90 });
  await table.settled();
  truthy('it is not home', (await table.offset(wrong)) < 1);
  equal('reports', await attempts(table), [`attempt ${last.ring}: correct (${last.bead})`, `attempt ${rings[1].ring}: retry (${rings[1].bead})`]);
  equal('the ring that waits for another try', await ringNow(table), rings[1].ring);
});

/** The place of something in the new room. On a busy computer the stage needs a moment to get used to it. */
async function afterTurning(table, locator) {
  await locator.evaluate(async (element) => {
    for (let still = 0, before = ''; still < 6; ) {
      await new Promise(requestAnimationFrame);
      const { x, y } = element.getBoundingClientRect();
      still = before === `${x} ${y}` ? still + 1 : 0;
      before = `${x} ${y}`;
    }
  });
  return table.at(locator);
}
check('fingers drag, and somebody turns the phone', TWO_RINGS, async (table) => {
  const turn = (width, height) => table.page.setViewportSize({ width, height });
  const [first, second] = await solution(table);
  await table.swipe(await table.at(table.piece(second.bead)), await table.at(table.target(second.ring)));
  await turn(844, 390);
  await isFull(table.page, second.ring);
  await table.settled();
  truthy('the bead is not in its ring', (await table.offset(second.ring.replace('gap', 'bead'))) < 1);
  // Now with a bead in the hand.
  const from = await table.at(table.piece(first.bead));
  await table.touch('touchStart', from);
  await table.touch('touchMove', { x: from.x, y: from.y - 40 });
  await turn(390, 844);
  await table.touch('touchMove', await afterTurning(table, table.target(first.ring)));
  await table.touch('touchEnd');
  await isSolved(table.page);
  equal('reports', await attempts(table), [second, first].map(({ ring, bead }) => `attempt ${ring}: correct (${bead})`));
}, FINGERS);

/* ---------- Keys and readers ---------- */

check('keys only', `${FOUR_RINGS}&lang=ar`, async (table) => {
  const { keyboard } = table.page;
  const rings = await solution(table);
  const place = () => table.page.evaluate(() => document.activeElement.closest('[data-target]')?.dataset.target ?? document.activeElement.dataset.piece ?? null);
  /** The help button of the player comes first. */
  const tabTo = async (id) => {
    for (let i = 0; i < 20 && (await place()) !== id; i++) await keyboard.press('Tab');
    equal('the focus', await place(), id);
  };
  // Choose the second ring, then its bead.
  await tabTo(rings[1].ring);
  await keyboard.press('Enter');
  equal('the ring that waits', await ringNow(table), rings[1].ring);
  await tabTo(rings[1].bead);
  await keyboard.press('Enter');
  await isFull(table.page, rings[1].ring);
  equal('the focus stays', await place(), rings[1].bead);
  await table.settled();
  equal('the ring that waits next', await ringNow(table), rings[2].ring);
  // Arrow keys walk over the other beads as they are seen.
  const [from, to] = await Promise.all([table.at(table.piece(rings[1].bead)), table.at(table.piece(rings[2].bead))]);
  for (let i = 0; i < 5 && (await place()) !== rings[2].bead; i++) await keyboard.press(to.x > from.x ? 'ArrowRight' : 'ArrowLeft');
  await keyboard.press(' ');
  await isFull(table.page, rings[2].ring);
  equal('reports', (await attempts(table)).map((line) => line.includes('correct')), [true, true]);
});

check('a reader hears a list, also when a picture is lost', demo('LostPicture'), async (table) => {
  const [{ ring, bead }] = await solution(table);
  const position = Number(ring.replace('gap-', '')) + 1;
  const list = table.page.getByRole('list', { name: 'The row' });
  equal('beads', await list.getByRole('listitem').count(), 6);
  const labels = await list.getByRole('button').evaluateAll((beads) => beads.map((bead) => bead.getAttribute('aria-label')));
  truthy(`the list is ${labels}`, labels.every((label, i) => (i + 1 === position ? label === `${position}: empty` : new RegExp(`^${i + 1}: \\w+$`).test(label))));
  const help = await table.piece(bead).evaluate((element) => document.getElementById(element.getAttribute('aria-describedby')).textContent);
  truthy(`the help is "${help}"`, help.includes('ring that is waiting'));
  await table.piece(bead).click();
  await isSolved(table.page);
  const news = (await table.log()).filter((line) => line.startsWith('announce'));
  equal('announcements', news.length, 1);
  truthy(news[0], new RegExp(`Place ${position}: \\w+\\. It fits! The row is complete\\.`).test(news[0]));
});

/* ---------- Help ---------- */

/** What is said for those who listen comes a moment after it can be seen. */
const says = ({ page }, words) =>
  page.waitForFunction((words) => document.querySelector('.z1-harness-log').textContent.includes(words), words, { timeout: 5000 })
    .catch(() => truthy(`nobody says "${words}"`, false));
/** Bands around everything that is repeated, and the same in words. */
async function showsWhatRepeats(table) {
  const beads = await row(table);
  const rule = ruleOf(beads);
  equal('bands around what is repeated', await table.page.locator('.pattern-units > g').count(), Math.ceil(beads.length / rule.length));
  await says(table, `This comes again and again: ${rule.join(', ')}.`);
}

check('help leads to the answer', TWO_RINGS, async (table) => {
  const ask = () => table.page.locator('.z1-harness-top button').click();
  const glowing = table.page.locator('[data-choice] [data-piece]:has([data-state="hint"])');
  const [first, last] = await solution(table);
  await ask();
  await showsWhatRepeats(table);
  equal('beads that glow', await glowing.count(), 0);
  await ask();
  const [name, ...rest] = (await glowing.getAttribute('aria-label')).split(', ');
  equal('what a reader hears', rest, ['look here']);
  await says(table, `Place ${Number(first.ring.slice(4)) + 1} is waiting for this bead: ${name}.`);
  // It is said as well, for everybody.
  await says(table, 'sayResource');
  await glowing.click();
  await isFull(table.page, first.ring);
  await table.settled();
  equal('beads that glow for the next ring', await glowing.count(), 0);
  // Now the last ring fills itself, and that does not count.
  await ask();
  await isFull(table.page, last.ring);
  await table.piece(await wrongFor(table, '')).click({ force: true });
  equal('reports', (await table.log()).filter((line) => /attempt|complete/.test(line)).length, 1);
});

check('the answer says what repeats, also when nobody has asked for a hint', `${TWO_RINGS}&reveal=1`, async (table) => {
  await table.page.waitForFunction(() => !document.querySelector('.pattern-gap:not([data-full])'));
  await showsWhatRepeats(table);
  equal('reports', (await table.log()).filter((line) => /attempt|complete/.test(line)), []);
});

check('behind a menu neither the answer nor the song goes on', `${FOUR_RINGS}`, async (table) => {
  const pause = table.page.getByRole('button', { name: 'Pause' });
  const empty = () => table.page.locator('.pattern-gap:not([data-full])').count();
  const rings = await solution(table);
  for (let i = 0; i < 3; i++) await table.page.locator('.z1-harness-top button').click();
  await isFull(table.page, rings[0].ring);
  await pause.click();
  const before = await empty();
  truthy('all beads came at once', before > 0);
  await table.page.waitForTimeout(2500);
  equal('empty rings', await empty(), before);
  await pause.click();
  await table.page.waitForFunction(() => !document.querySelector('.pattern-gap:not([data-full])'));
  await table.page.waitForFunction(() => [...document.querySelectorAll('.z1-harness-log li')].filter((line) => line.textContent.startsWith('sayResource')).length >= 4);
});

check('the song of a whole row waits behind a menu', TWO_RINGS, async (table) => {
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await tapQuickly(table, (await solution(table)).map(({ bead }) => bead));
  await pause.click();
  await table.page.evaluate(() => {
    window.lights = 0;
    const look = () => {
      window.lights += document.getAnimations().filter(({ effect, playState }) => effect.target.matches('[data-light]') && playState === 'running').length;
      requestAnimationFrame(look);
    };
    setTimeout(look, 500);
  });
  await table.page.waitForTimeout(3000);
  equal('beads that sing behind the menu', await table.page.evaluate(() => window.lights), 0);
  equal('complete', await count(table, 'complete'), 0);
  await pause.click();
  await isSolved(table.page);
  truthy('nobody sang', (await table.page.evaluate(() => window.lights)) > 0);
});

check('nothing moves for those who asked for calm', `${TWO_RINGS}&reduced=1`, async (table) => {
  // The page takes notes the whole time, because some lights are over before a busy computer gets around to looking.
  await table.page.evaluate(() => {
    const notes = (window.notes = { lights: 0, moves: 0 });
    const look = () => {
      for (const { effect } of document.getAnimations()) {
        if (effect.target.matches('[data-light]')) notes.lights++;
        if (effect.target.closest('.pattern-stage') && effect.getTiming().duration > 1 && effect.getKeyframes().some(({ transform }) => transform && transform !== 'none')) notes.moves++;
      }
      requestAnimationFrame(look);
    };
    look();
  });
  const [first, second] = await solution(table);
  await table.piece(first.bead).click();
  await isFull(table.page, first.ring);
  await table.piece(second.bead).click();
  await isSolved(table.page);
  await isNextRound(table.page);
  // The beads have lit up one after the other, and that was all.
  const { lights, moves } = await table.page.evaluate(() => window.notes);
  truthy('no bead lights up', lights > 0);
  equal('things that move', moves, 0);
});

await runChecks();
