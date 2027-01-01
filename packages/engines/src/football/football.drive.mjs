// Plays football with a mouse, with fingers, with taps and with keys only, alone and for two.
import { createRng } from '@zero1/core';
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';
import { aimOfTap, firstAim, PULL, turnAim } from './aiming.ts';
import { arrange } from './arrange.ts';
import { football } from './logic.ts';
import { radians } from './pitch.ts';
import { placeIn, toScreen } from './place.ts';
import { play, powerOf, speedAt } from './shots.ts';

const GAME = 'demo=engines/football/football&name=';
const PHONE = { hasTouch: true, viewport: { width: 390, height: 844 } };

/** The same round that the page shows, and how to touch it: from the ball, and into any direction. */
async function sceneOf({ page }, { level = 1, round = 0, keeper = 'friend' } = {}) {
  const rules = { rounds: null };
  const rounds = football.plan(football.schema.parse({ keeper }), { difficulty: level, rng: createRng(1), rules });
  const { x: left, y: top, width, height } = await page.locator('.fb-board').boundingBox();
  const place = placeIn({ width, height });
  const { pitch, good } = arrange(rounds[round], place.shape);
  const at = (spot) => {
    const { x, y } = toScreen(place, spot);
    return { x: x + left, y: y + top };
  };
  const { x, y } = pitch.ball;
  /** Where a finger that began on the ball has to let go for this shot. */
  const pullFor = ({ angle, speed }) => {
    const far = PULL.least + powerOf(pitch, speed) * (PULL.full - PULL.least);
    return at({ x: x - Math.sin(radians(angle)) * far, y: y + Math.cos(radians(angle)) * far });
  };
  return { pitch, good, at, ball: at(pitch.ball), pullFor };
}
const reports = async (table) => (await table.log()).filter((line) => /^(attempt|complete|ignored)/.test(line));
const until = (table, line, times = 1) =>
  table.page.waitForFunction(([line, times]) => [...document.querySelectorAll('.z1-harness-log li')].filter(({ textContent }) => textContent === line).length >= times, [line, times]);
const ballAt = ({ page }) => page.locator('.fb-ball').evaluate((ball) => ball.style.transform);
/** Which shot surely misses. */
const wide = (pitch) => [-70, 70, -60, 60, 50, -50].map((angle) => ({ angle, speed: speedAt(pitch, 0.1) })).find((aim) => play(pitch, aim).end === 'out');
const hint = ({ page }) => page.locator('.z1-harness-bar').getByRole('button').first().dispatchEvent('click');

check('pulls back with a mouse and scores', `${GAME}Game&level=1`, async (table) => {
  const { good, ball, pullFor } = await sceneOf(table);
  await table.mouse(ball, pullFor(good), { release: false });
  equal('the arrow', await table.page.locator('.fb-aim').evaluate((arrow) => arrow.style.opacity), '1');
  await table.page.mouse.up();
  await until(table, 'complete');
  equal('reports', await reports(table), ['attempt goal: correct', 'complete']);
});

check('misses, looks at the trail, and scores with the second try', `${GAME}Game&level=2`, async (table) => {
  const { pitch, good, ball, pullFor } = await sceneOf(table, { level: 2 });
  await table.mouse(ball, pullFor(wide(pitch)));
  await until(table, 'attempt goal: retry');
  truthy('there is no trail', (await table.page.locator('.fb-trail').count()) > 2);
  // Nobody has to wait until the ball is back.
  await table.mouse(ball, pullFor(good));
  await until(table, 'complete');
  equal('reports', await reports(table), ['attempt goal: retry', 'attempt goal: correct', 'complete']);
});

check('swipes with a finger towards the goal', `${GAME}Game&level=1&lang=ar`, async (table) => {
  const { good, ball, at, pitch } = await sceneOf(table);
  const { x, y } = pitch.ball;
  await table.swipe(ball, at({ x: x + Math.sin(radians(good.angle)) * 3, y: y - Math.cos(radians(good.angle)) * 3 }), 5);
  await until(table, 'complete');
  equal('reports', await reports(table), ['attempt goal: correct', 'complete']);
}, PHONE);

check('taps into the goal, and a tap behind the ball is no missed shot', `${GAME}Game&level=1&tap=1`, async (table) => {
  const { pitch, at } = await sceneOf(table);
  const tap = async (spot) => {
    const { x, y } = at(spot);
    await table.page.touchscreen.tap(x, y);
  };
  const start = await ballAt(table);
  await tap({ x: pitch.ball.x + 0.4, y: pitch.ball.y + 1.2 });
  await table.page.waitForFunction((start) => document.querySelector('.fb-ball').style.transform !== start, start);
  await table.page.waitForFunction((start) => document.querySelector('.fb-ball').style.transform === start, start);
  equal('reports', await reports(table), []);
  const spot = [-0.35, -0.2, 0, 0.2, 0.35].map((share) => ({ x: pitch.goal.x + share * pitch.goal.width, y: 0.1 })).find((spot) => play(pitch, aimOfTap(pitch, spot)).end === 'goal');
  await tap(spot);
  await until(table, 'complete');
}, PHONE);

check('plays with keys only', `${GAME}Game&level=3`, async (table) => {
  const { pitch } = await sceneOf(table, { level: 3 });
  // Looks for some presses that score.
  let keys = null;
  for (let turns = -20; turns <= 20 && !keys; turns++) for (let power = 5; power >= -4 && !keys; power--) {
    let aim = turnAim(pitch, firstAim(pitch), 0, 0);
    for (let i = 0; i < Math.abs(turns); i++) aim = turnAim(pitch, aim, 3 * Math.sign(turns), 0);
    for (let i = 0; i < Math.abs(power); i++) aim = turnAim(pitch, aim, 0, Math.sign(power));
    if (play(pitch, aim).end === 'goal') keys = [...Array(Math.abs(turns)).fill(turns < 0 ? 'ArrowLeft' : 'ArrowRight'), ...Array(Math.abs(power)).fill(power < 0 ? 'ArrowDown' : 'ArrowUp')];
  }
  truthy('no keys score', keys);
  await table.page.locator('.fb-board').focus();
  for (const key of ['ArrowUp', ...keys, 'Enter']) await table.page.keyboard.press(key);
  await until(table, 'complete');
  truthy('screen readers hear nothing of the aim', (await table.log()).some((line) => /^announce ".*Strength/.test(line)));
});

check('shows a good shot as often as somebody asks, and pulls the aim towards it', `${GAME}Game&level=3&round=1`, async (table) => {
  const { good, ball, pullFor } = await sceneOf(table, { level: 3, round: 1 });
  equal('tips', await table.page.locator('.fb-tip').count(), 0);
  await hint(table);
  await table.page.waitForSelector('.fb-tip');
  await hint(table);
  await hint(table);
  await table.mouse(ball, pullFor({ ...good, angle: good.angle + 5 }));
  await until(table, 'complete');
  equal('reports', await reports(table), ['attempt goal: correct', 'complete']);
});

check('stands still while the game is paused', `${GAME}Game&level=1&speed=0.5`, async (table) => {
  const { good, ball, pullFor } = await sceneOf(table);
  const pause = () => table.page.locator('.z1-harness-bar').getByRole('button', { name: 'Pause' }).dispatchEvent('click');
  await table.mouse(ball, pullFor(good));
  await pause();
  await table.page.waitForTimeout(200);
  const before = await ballAt(table);
  await table.page.waitForTimeout(400);
  equal('the ball', await ballAt(table), before);
  await pause();
  await until(table, 'complete');
});

check('whoever takes hold while the ball still rolls gets it when it lies still', `${GAME}Game&level=2`, async (table) => {
  const { pitch, good, ball, pullFor } = await sceneOf(table, { level: 2 });
  await table.mouse(ball, pullFor(wide(pitch)));
  await table.page.mouse.move(ball.x, ball.y);
  await table.page.mouse.down();
  equal('reports while it rolls', await reports(table), []);
  await until(table, 'attempt goal: retry');
  const to = pullFor(good);
  await table.page.mouse.move(to.x, to.y, { steps: 6 });
  await table.page.mouse.up();
  await until(table, 'complete');
  equal('reports', await reports(table), ['attempt goal: retry', 'attempt goal: correct', 'complete']);
});

check('calls a goal before the praise, and says what the dots are for', `${GAME}Game&level=1`, async (table) => {
  const { good, ball, pullFor } = await sceneOf(table);
  await hint(table);
  await until(table, 'say "Follow the yellow dots!"');
  await table.mouse(ball, pullFor(good));
  await until(table, 'complete');
  const log = await table.log();
  const [goal, cry, end] = ['attempt goal: correct', 'say "Goal!"', 'complete'].map((line) => log.indexOf(line));
  truthy(`goal, cry and praise came as ${goal}, ${cry}, ${end}`, goal >= 0 && goal < cry && cry < end);
});

check('the menu opens right after a goal: nobody calls, and the praise waits', `${GAME}Game&level=1`, async (table) => {
  const { good, ball, pullFor } = await sceneOf(table);
  await table.page.evaluate(() => new MutationObserver((_, watch) => {
    if (!document.querySelector('.z1-harness-log ol').textContent.includes('goal: correct')) return;
    watch.disconnect();
    document.querySelector('.z1-harness-bar [aria-label="Pause"]').click();
  }).observe(document.querySelector('.z1-harness-log'), { childList: true, subtree: true }));
  await table.mouse(ball, pullFor(good));
  await until(table, 'attempt goal: correct');
  await table.page.waitForTimeout(2500);
  truthy('something went on behind the menu', !(await table.log()).some((line) => /^(say|complete|ignored)/.test(line)));
  await table.page.evaluate(() => document.querySelector('.z1-harness-bar [aria-label="Pause"]').click());
  await until(table, 'complete');
});

check('for two: one finger shoots while another one moves the keeper', `${GAME}ForTwo&level=1`, async (table) => {
  const { pitch, ball, at } = await sceneOf(table, { keeper: 'child' });
  const [left, right] = [-1.2, 1.2].map((x) => at({ x: pitch.goal.x + x, y: 0.6 }));
  const one = { x: 0, y: 0, id: 1 };
  /** He stands there, and has stopped. */
  const goes = (side) =>
    table.page.waitForFunction((side) => {
      const x = Number(/-?[\d.]+/.exec(document.querySelector('.fb-keeper').style.transform)[0]);
      const before = window.keeperWas;
      window.keeperWas = x;
      return x * side > 10 && x === before;
    }, side, { polling: 250 });
  await table.touch('touchStart', { ...left, id: 0 });
  await goes(-1);
  await table.touch('touchMove', { ...right, id: 0 });
  await goes(1);
  // The other child shoots straight at him.
  await table.touch('touchStart', { ...right, id: 0 }, { ...one, ...ball });
  const from = at({ x: pitch.ball.x, y: pitch.ball.y });
  const angle = Math.atan2(pitch.goal.x + 1.2 - pitch.ball.x, pitch.ball.y - 0.6);
  const to = at({ x: pitch.ball.x - Math.sin(angle) * 1.5, y: pitch.ball.y + Math.cos(angle) * 1.5 });
  for (const share of [0.3, 0.6, 1]) await table.touch('touchMove', { ...right, id: 0 }, { ...one, x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });
  await table.touch('touchEnd');
  await until(table, 'complete');
  truthy('it was not caught', (await table.log()).includes('announce "Caught!"'));
  equal('reports', await reports(table), ['attempt goal: correct', 'complete']);
}, PHONE);

check('for two: the keeper listens to A and D while the shooter aims with arrows', `${GAME}ForTwo&level=1`, async (table) => {
  const x = () => table.page.locator('.fb-keeper').evaluate((keeper) => Number(/-?[\d.]+/.exec(keeper.style.transform)[0]));
  await table.page.keyboard.down('d');
  await table.page.waitForFunction(() => Number(/-?[\d.]+/.exec(document.querySelector('.fb-keeper').style.transform)[0]) > 10);
  await table.page.keyboard.press('ArrowLeft');
  await table.page.keyboard.up('d');
  await table.page.waitForTimeout(100);
  const there = await x();
  await table.page.waitForTimeout(300);
  equal('the keeper after the key', await x(), there);
  equal('the arrow', await table.page.locator('.fb-aim').evaluate((arrow) => arrow.style.opacity), '1');
});

check('a phone that is turned gets another pitch, and the game goes on', `${GAME}Game&level=1`, async (table) => {
  const { ball, pullFor, good } = await sceneOf(table);
  await table.mouse(ball, pullFor(good), { release: false });
  await table.page.setViewportSize({ width: 844, height: 390 });
  await table.page.waitForTimeout(500);
  await table.page.mouse.up();
  const next = await sceneOf(table);
  await table.mouse(next.ball, next.pullFor(next.good));
  await until(table, 'complete');
}, PHONE);

check('a phone that is turned after a goal does not ask for another one', `${GAME}Game&level=1&speed=0.5`, async (table) => {
  const { good, ball, pullFor } = await sceneOf(table);
  await table.mouse(ball, pullFor(good));
  await until(table, 'attempt goal: correct');
  await table.page.setViewportSize({ width: 844, height: 390 });
  await until(table, 'complete');
  equal('reports', await reports(table), ['attempt goal: correct', 'complete']);
}, PHONE);

check('in calm mode nothing moves by itself, and the ball still flies', `${GAME}Game&level=2`, async (table) => {
  await table.page.evaluate(() => (document.documentElement.dataset.motion = 'reduced'));
  await table.page.waitForTimeout(300);
  const keeper = () => table.page.locator('.fb-keeper').evaluate((element) => element.style.transform);
  const before = await keeper();
  await table.page.waitForTimeout(500);
  equal('the keeper', await keeper(), before);
  const { good, ball, pullFor } = await sceneOf(table, { level: 2 });
  await table.mouse(ball, pullFor(good));
  await until(table, 'complete');
});

await runChecks();
