// A child wins the big challenge of a world and takes the certificate home: on paper, or as a picture.
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { BROWSER, goTo, newComputer } from './computers.ts';
import { openInternet } from './internet.ts';
import { button, openPresents, photograph, playMemory, welcome } from './people.ts';

test('from the last game of a world to its certificate', async () => {
  test.setTimeout(4 * 60_000);
  const internet = await openInternet();
  const computer = await newComputer('certificate', { calm: true });
  try {
    const { page } = computer;
    await welcome(page);
    await goTo(page, '/me/certificate/letter-forest');
    await expect(page.getByText('A certificate waits for you here: Letter Forest!')).toBeVisible();

    await goTo(page, '/play/word-memory');
    await playMemory(page);
    await openPresents(page);
    await expect(button(page, 'My certificate')).toBeVisible();
    await photograph(page, 'challenge-won');
    await button(page, 'My certificate').click();
    const paper = page.getByRole('group', { name: 'My certificate' });
    await expect(paper).toContainText('Letter Forest');
    await photograph(page, 'certificate');

    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save it').click()]);
    // Somebody who plays without a name gets a line to write it on.
    expect(file.suggestedFilename()).toBe('Certificate - Letter Forest.png');
    const picture = await readFile(await file.path());
    expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([2376, 1680]);
    // An empty sheet would be much smaller.
    expect(picture.length).toBeGreaterThan(400_000);

    // Only Chrome can print into a file for a test.
    if (BROWSER === 'chrome') {
      const print = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
      expect(print.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
      const [, width, height] = print.match(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/)!.map(Number);
      expect([width, height].map(Math.round)).toEqual([842, 595]);
    }

    // Back leads to the world, and the passport shows the seal from now on, also after a restart.
    await page.locator('.screen-head').getByRole('button').first().click();
    await expect(page).toHaveURL(/#\/worlds\/letter-forest$/);
    const again = await computer.restart('#/me/progress');
    await expect(button(again, /^Letter Forest\. .* My certificate$/)).toBeVisible();
    expect(computer.errors).toEqual([]);
    expect(computer.strangers).toEqual([]);
  } finally {
    await computer.close();
    await internet.close();
  }
});
