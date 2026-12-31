// Plays the tilting board in a real browser, with a mouse, a finger and keys.
//   node packages/engines/src/balance/balance.drive.mjs          everything
//   node packages/engines/src/balance/balance.drive.mjs finger   only the checks with this word
import { check, equal, runChecks, truthy } from '@zero1/engine-sdk/harness/driver.mjs';

const demo = (name, more = '') => `demo=engines/balance/balance&name=${name}${more}`;
/** A straight board: the flag is four places to the right of the ball. */
const straight = (more = '') => demo('Board', `&board=0${more}`);

const until = (table, what, isTrue, about) =>
  table.page.waitForFunction(isTrue, about).catch(async () => {
    throw new Error(`waited in vain until ${what}. The log: ${(await table.log()).join(' | ')}`);
  });
const logged = (table, line) => until(table, `the log says "${line}"`, (line) => [...document.querySelectorAll('.z1-harness-log li')].some(({ textContent }) => textContent === line), line);
const reports = async ({ log }) => (await log()).filter((line) => /^(attempt|solved|complete)/.test(line));
const SOLVED = ['attempt flag: correct', 'attempt no fall: correct', 'attempt one fall: correct', 'solved', 'complete'];

/** The middle of a part of the board. */
const middle = (table, selector) => table.at(table.page.locator(selector).first());
const ballAt = (table) => middle(table, '.bl-ball');

check('the joystick, pushed with a mouse, brings the ball to the flag', straight(), async (table) => {
  const { x, y } = await middle(table, '.bl-stick');
  await table.mouse({ x, y }, { x: x + 90, y }, { release: false });
  await logged(table, 'complete');
  await table.page.mouse.up();
  equal('the reports', await reports(table), SOLVED);
});

check('a finger on the board pulls the ball', straight(), async (table) => {
  const before = await ballAt(table);
  const goal = await middle(table, '.bl-goal');
  await table.touch('touchStart', { x: before.x + 60, y: before.y });
  await table.touch('touchMove', { x: before.x + 120, y: before.y });
  await until(table, 'the ball has moved', (x) => document.querySelector('.bl-ball').getBoundingClientRect().x > x, before.x + 30);
  await table.touch('touchMove', goal);
  await logged(table, 'complete');
  await table.touch('touchEnd');
  equal('the reports', await reports(table), SOLVED);
}, { hasTouch: true, viewport: { width: 1024, height: 768 } });

check('arrow keys, on a board that is turned on a phone', straight(), async (table) => {
  // The flag is below the ball now.
  await table.page.keyboard.down('ArrowDown');
  await logged(table, 'complete');
  await table.page.keyboard.up('ArrowDown');
  equal('the reports', await reports(table), SOLVED);
}, { hasTouch: true, viewport: { width: 390, height: 844 } });

check('a fall is no end: the ball laughs and goes on', demo('Board', '&board=9'), async (table) => {
  // Straight ahead is a hole.
  await table.page.keyboard.down('ArrowRight');
  await logged(table, 'attempt no fall: retry');
  await table.page.keyboard.up('ArrowRight');
  await until(table, 'the ball laughs', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'laughing');
  await until(table, 'the ball is happy again', () => document.querySelector('.bl-ball-drawing').dataset.mood === 'happy');
  const [ball, land] = [await ballAt(table), await table.page.locator('.bl-floor').boundingBox()];
  truthy('the ball is not at the start', ball.x < land.x + land.width / 6 && ball.y < land.y + land.height / 4);
  equal('the reports', await reports(table), ['attempt no fall: retry']);
});

check('footprints show the way as often as somebody asks', straight(), async (table) => {
  equal('footprints at the beginning', await table.page.locator('.bl-print').count(), 0);
  const help = table.page.locator('.z1-harness-top button');
  for (let i = 0; i < 4; i++) await help.click();
  truthy('there are no footprints', (await table.page.locator('.bl-print').count()) > 4);
  truthy('nobody was told the way', (await table.log()).includes('announce "This way: right"'));
});

// Slow, so that the ball does not arrive before a busy computer has pressed the button.
check('nothing moves in a pause, and a key that was held does not count afterwards', straight('&speed=0.15'), async (table) => {
  const leans = (isLeaning) => until(table, `the board ${isLeaning ? 'leans' : 'is level'}`, (isLeaning) => {
    const [, angle] = /rotateY\((-?[\d.]+)deg/.exec(document.querySelector('.bl-tray').style.transform);
    return isLeaning ? Number(angle) > 8 : Math.abs(angle) < 0.1;
  }, isLeaning);
  const pause = table.page.getByRole('button', { name: 'Pause' });
  await table.page.keyboard.down('ArrowRight');
  await leans(true);
  await pause.click();
  await table.page.waitForTimeout(150);
  const before = await ballAt(table);
  await table.page.waitForTimeout(500);
  equal('the ball', await ballAt(table), before);
  await pause.click();
  await leans(false);
  equal('the reports', await reports(table), []);
});

check('a wrong number shakes, and the numbers go on', demo('Two'), async (table) => {
  // The ball is in the middle. Below it are 1, a free place, the ball, 2 and the gate.
  const hold = async (key, line) => {
    await table.page.keyboard.down(key);
    await (line ? logged(table, line) : table.page.waitForTimeout(1200));
    await table.page.keyboard.up(key);
  };
  await hold('ArrowDown');
  await hold('ArrowRight', 'attempt number 1: retry');
  await hold('ArrowLeft', 'attempt number 1: correct');
  await hold('ArrowRight', 'complete');
  equal('the last reports', (await reports(table)).slice(-4), ['attempt number 1: correct', 'attempt number 2: correct', 'solved', 'complete']);
  truthy('nobody was told of the gate', (await table.log()).includes('announce "The gate is open."'));
});

check('the ball keeps its place when the window turns', straight(), async (table) => {
  const share = () => table.page.evaluate(() => {
    const [ball, land] = ['.bl-ball', '.bl-floor'].map((selector) => document.querySelector(selector).getBoundingClientRect());
    const [x, y] = [(ball.x + ball.width / 2 - land.x) / land.width, (ball.y + ball.height / 2 - land.y) / land.height];
    return land.width > land.height ? x : y;
  });
  // A finger holds it in the middle of the board.
  const land = await middle(table, '.bl-floor');
  const ball = await ballAt(table);
  await table.mouse(ball, { x: land.x, y: ball.y }, { release: false });
  await until(table, 'the ball is in the middle', (x) => Math.abs(document.querySelector('.bl-ball').getBoundingClientRect().x - x) < 60, land.x - 30);
  await table.page.mouse.up();
  await table.page.waitForTimeout(1500);
  const before = await share();
  await table.page.setViewportSize({ width: 390, height: 844 });
  await table.page.waitForTimeout(500);
  const after = await share();
  truthy(`it was at ${before} and is at ${after}`, before > 0.3 && Math.abs(before - after) < 0.04);
});

await runChecks();
