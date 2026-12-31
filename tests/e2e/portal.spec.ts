// An administrator looks at the next release before anybody else does, publishes it, and
// takes it back. The website follows each time.
import { expect, test, type Page } from '@playwright/test';
import { BROWSER, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { button, openPicker, photograph, welcome } from './people.ts';
import { ADMIN_URL } from './places.ts';
import { addFiles, makeReady, paint, publish, signIn } from './portal.ts';

test('a release can be tried out, published and taken back', async () => {
  test.setTimeout(10 * 60_000);
  const internet = await openInternet();
  const [office, website] = await Promise.all([newComputer('office', { site: ADMIN_URL }), newComputer('website')]);
  /** Is the dragon among the pictures that a teacher can choose from? */
  const expectDragon = async (page: Page, isThere: boolean) => {
    const picker = await openPicker(page, 'Memory cards', 'paper dragon');
    const dragon = picker.locator('.lib-tile').getByRole('button', { name: 'paper dragon', exact: true });
    if (isThere) await expect(dragon).toBeVisible();
    else await expect(picker.getByText('No picture found')).toBeVisible();
  };
  try {
    await welcome(website.page);

    await test.step('a wrong password opens nothing', async () => {
      const { page } = office;
      await page.getByRole('textbox', { name: 'Email' }).fill('somebody@example.org');
      await page.getByRole('textbox', { name: 'Password' }).fill('not the password');
      await button(page, 'Sign in').click();
      await expect(page.getByText('The email or the password is not right.')).toBeVisible();
      // Firefox does not write this answer into its console.
      expect(office.errors.splice(0)).toEqual(BROWSER === 'firefox' ? [] : [expect.stringContaining('401')]);
      await signIn(page);
    });

    await test.step('a new picture waits for the next release', async () => {
      const { page } = office;
      await addFiles(page, await paint(page, [{ name: 'paper dragon', shows: 'monster', color: '#E45C99' }]));
      await makeReady(page, 1);
      await expectDragon(await website.restart(), false);
    });

    await test.step('the administrator tries it out, and nobody else sees it', async () => {
      const { page } = office;
      await page.getByRole('link', { name: 'Releases', exact: true }).click();
      const opened = page.waitForEvent('popup');
      await button(page, 'Open the app').click();
      const trial = await opened;
      await welcome(trial);
      await expect(trial.getByText('This is the next release, not published yet.')).toBeVisible();
      await expectDragon(trial, true);
      await photograph(trial, 'portal-1-trial');
      await trial.close();
      await expectDragon(await website.restart(), false);
    });

    let release = 0;
    await test.step('after the publication the website has it', async () => {
      release = await publish(office.page, 'A dragon made of paper');
      await expectDragon(await website.restart(), true);
    });

    await test.step('the administrator goes back to the release before', async () => {
      const { page } = office;
      await page.getByRole('tab', { name: 'Earlier releases' }).click();
      await button(page.locator('.release-track > li').filter({ has: page.locator('.release-ring', { hasText: String(release - 1) }) }), 'Go back to this one').click();
      await photograph(page, 'portal-2-back');
      await button(page.getByRole('dialog'), 'Go back').click();
      await expect(page.getByRole('dialog').getByText(`Release ${release + 1} is out`)).toBeVisible();
      await button(page.getByRole('dialog'), 'Done').click();
      await photograph(page, 'portal-3-earlier');
      await expectDragon(await website.restart(), false);
    });

    expect([...office.errors, ...office.strangers, ...website.errors, ...website.strangers]).toEqual([]);
  } finally {
    await Promise.all([office, website].map((computer) => computer.close().catch(() => {})));
    await internet.close();
  }
});
