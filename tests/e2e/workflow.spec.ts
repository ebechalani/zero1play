// The complete way of a picture: from an administrator to a child who plays without internet.
// The numbers are those of the 15 steps that Zero1 Education asked for.
//
// Every person has a browser of their own. "Installed" means the app in its own window, as it
// is installed from the website. It asks before it downloads, as the apps for Windows and tablets do.
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { goTo, newComputer, waitUntilOfflineReady } from './computers.ts';
import { openInternet } from './internet.ts';
import { button, createGame, openPicker, openPresents, photograph, playMemory, welcome } from './people.ts';
import { ADMIN_URL } from './places.ts';
import { addFiles, makeReady, nameIt, paint, publish, shelve, signIn } from './portal.ts';

const MONSTERS = [
  { name: 'blue monster', fr: 'monstre bleu', ar: 'وَحْشٌ أَزْرَقُ', color: '#3B82F6', eyes: 1 },
  { name: 'red monster', fr: 'monstre rouge', ar: 'وَحْشٌ أَحْمَرُ', color: '#F05252', eyes: 2 },
  { name: 'green monster', fr: 'monstre vert', ar: 'وَحْشٌ أَخْضَرُ', color: '#22A861', eyes: 3 },
  { name: 'purple monster', fr: 'monstre violet', ar: 'وَحْشٌ بَنَفْسَجِيٌّ', color: '#8B5CF6', eyes: 4 },
  { name: 'orange monster', fr: 'monstre orange', ar: 'وَحْشٌ بُرْتُقَالِيٌّ', color: '#F59E42', eyes: 2 },
  { name: 'pink monster', fr: 'monstre rose', ar: 'وَحْشٌ زَهْرِيٌّ', color: '#EC6AA8', eyes: 3 },
];
const SIX = MONSTERS.map(({ name }) => name);

test('from a new picture to a child who plays without internet', async () => {
  test.setTimeout(15 * 60_000);
  const internet = await openInternet();
  const computers = await Promise.all([
    newComputer('office', { site: ADMIN_URL }),
    newComputer('website'),
    newComputer('school', { installed: true }),
    newComputer('home', { installed: true }),
  ]);
  const [office, website, school, home] = computers;
  let file: Buffer;
  try {
    // All of them know the collection as it was before.
    await Promise.all([website, school, home].map(({ page }) => welcome(page)));
    await waitUntilOfflineReady(home.page);

    await test.step('1: an administrator uploads pictures of their own', async () => {
      const { page } = office;
      await signIn(page);
      await addFiles(
        page,
        await paint(page, [
          ...MONSTERS.map(({ name, color, eyes }) => ({ name, color, eyes, shows: 'monster' as const })),
          { name: 'captain rio', shows: 'hero', color: '#14B8A6' },
          { name: 'bg-monster island', shows: 'place', color: '#4FB477' },
        ]),
      );
      for (const { name, fr, ar } of MONSTERS) await nameIt(page, name, { fr, ar });
      await nameIt(page, 'captain rio', { fr: 'capitaine Rio', ar: 'الْقُبْطَانُ رِيُو' });
      await nameIt(page, 'monster island', { fr: 'île aux monstres', ar: 'جَزِيرَةُ الْوُحُوشِ' });
      for (const name of SIX) await shelve(page, name, 'Toys');
      await shelve(page, 'captain rio', 'Characters');
      await expect(page.locator('.library-names')).toContainText('Backgrounds');
      await expect(page.getByText('Everything is saved')).toBeVisible();
      await makeReady(page, MONSTERS.length + 2);
      await photograph(page, '01-upload');
    });

    let release = 0;
    await test.step('2: the administrator publishes them', async () => {
      release = await publish(office.page, 'Little monsters');
      await photograph(office.page, '02-published');
    });

    await test.step('3: the website shows them', async () => {
      const page = await website.restart();
      const picker = await openPicker(page, 'Memory cards', SIX[0]);
      await expect(picker.locator('.lib-tile').getByRole('button', { name: SIX[0], exact: true })).toBeVisible();
      await photograph(page, '03-website');
    });

    await test.step('4: the installed app asks, and downloads them', async () => {
      const page = await school.restart();
      await expect(page.getByText('New adventures are available!')).toBeVisible();
      await expect(page.getByText('Little monsters', { exact: true })).toBeVisible();
      await photograph(page, '04-news');
      await button(page, /^Download now/).click();
      await expect(page.getByText('New adventures have arrived!')).toBeVisible();
    });

    await test.step('5 to 9: a teacher makes a memory game with them, without an account', async () => {
      const { page } = school;
      await createGame(page, { template: 'Memory cards', title: 'Our monsters', pictures: SIX, background: 'monster island', character: 'captain rio' });
      await photograph(page, '05-studio');
    });

    await test.step('10: the game becomes a .zero1 file', async () => {
      const { page } = school;
      await button(page, 'Finish').click();
      const download = page.waitForEvent('download');
      await button(page, 'Save as a file').click();
      const saved = await download;
      expect(saved.suggestedFilename()).toBe('Our_monsters.zero1');
      file = await readFile(await saved.path());
    });

    await test.step('11: another computer opens it, which has never seen the monsters', async () => {
      const { page } = home;
      await goTo(page, '/activities');
      const chooser = page.waitForEvent('filechooser');
      await button(page, 'Open a file').first().click();
      await (await chooser).setFiles({ name: 'Our_monsters.zero1', mimeType: 'application/octet-stream', buffer: file });
      await expect(page.getByText('"Our monsters" was added')).toBeVisible();
    });

    await test.step('12: a child plays it without internet', async () => {
      await internet.down();
      const page = await home.restart();
      await expect(button(page, 'Create')).toBeVisible();
      await goTo(page, '/worlds/my-classroom');
      await button(page, /^Our monsters/).click();
      await playMemory(page, (round) => photograph(page, `12-round-${round}`));
      // Captain Rio has explained the game, so Captain Rio celebrates, too.
      await expect(page.locator('.zp-done-friend.z1-character img')).toBeVisible();
      await photograph(page, '12-done');
      const presents = await openPresents(page);
      await photograph(page, '13-present');
      expect(presents.length).toBeGreaterThan(0);
    });

    await test.step('13 and 14: stars, presents and the game are still there after switching off', async () => {
      const page = await home.restart();
      await expect(button(page, 'Create')).toBeVisible();
      await goTo(page, '/worlds/my-classroom');
      await expect(button(page, /^Our monsters.*3/)).toBeVisible();
      await photograph(page, '14-later');
      await goTo(page, '/activities');
      await expect(page.getByText('Our monsters').first()).toBeVisible();
    });

    await test.step('15: the teacher makes another game with the same pictures', async () => {
      await internet.up();
      const { page } = school;
      await button(page, 'My activities').click();
      await createGame(page, { template: 'Count and choose', title: 'How many monsters?', pictures: SIX });
      await button(page, 'Finish').click();
      await button(page, 'My activities').click();
      await expect(page.getByText('How many monsters?').first()).toBeVisible();
      await expect(page.getByText('Our monsters').first()).toBeVisible();
      await photograph(page, '15-second');
    });

    expect(release).toBeGreaterThan(1);
    for (const { errors, strangers } of computers) expect([...errors, ...strangers]).toEqual([]);
  } finally {
    await Promise.all(computers.map((computer) => computer.close().catch(() => {})));
    await internet.close();
  }
});
