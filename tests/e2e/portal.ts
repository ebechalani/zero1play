// What an administrator does in the portal, in the words that they see on the screen.
import { expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { button } from './people.ts';
import { REPO } from './places.ts';

/** Signs in with the first account of the demo, which exists on the content server of the tests only. */
export async function signIn(page: Page) {
  const { admins } = JSON.parse(await readFile(join(REPO, 'services', 'content-server', 'demo-admins.json'), 'utf8')) as { admins: { name: string; email: string; password: string }[] };
  await page.getByRole('textbox', { name: 'Email' }).fill(admins[0].email);
  await page.getByRole('textbox', { name: 'Password' }).fill(admins[0].password);
  await button(page, 'Sign in').click();
  await expect(page.getByRole('link', { name: 'Library' })).toBeVisible();
}

export interface Painting {
  /** The name of the file, without its ending. */
  name: string;
  /** A little monster with some eyes, somebody who can stand beside a game, or a landscape to play in. */
  shows: 'monster' | 'hero' | 'place';
  color: string;
  eyes?: number;
}

/** Pictures that no library has, painted on the spot like those of somebody with a tablet. */
export async function paint(page: Page, paintings: Painting[]): Promise<{ name: string; mimeType: string; buffer: Buffer }[]> {
  const files = await page.evaluate((all) => all.map(({ name, shows, color, eyes = 2 }) => {
    const canvas = document.createElement('canvas');
    const [width, height] = shows === 'place' ? [1600, 900] : shows === 'hero' ? [500, 800] : [600, 600];
    Object.assign(canvas, { width, height });
    const pen = canvas.getContext('2d')!;
    const shape = (fill: string, draw: () => void) => {
      pen.beginPath();
      draw();
      pen.fillStyle = fill;
      pen.fill();
    };
    if (shows === 'place') {
      shape('#BFE6FF', () => pen.rect(0, 0, width, height));
      shape('#FBBF24', () => pen.arc(1350, 170, 90, 0, 7));
      shape(color, () => pen.ellipse(500, 980, 1100, 420, 0, 0, 7));
      shape('#7BD389', () => pen.ellipse(1350, 1000, 900, 380, 0, 0, 7));
    } else {
      const [x, y, wide, high] = shows === 'hero' ? [250, 420, 170, 330] : [300, 330, 230, 220];
      for (const side of [-1, 1]) {
        shape(color, () => pen.ellipse(x + side * wide * 0.5, y - high, 26, 60, side * 0.4, 0, 7));
        shape(color, () => pen.ellipse(x + side * wide, y + 40, 60, 26, side * 0.5, 0, 7));
      }
      shape(color, () => pen.ellipse(x, y, wide, high, 0, 0, 7));
      for (let i = 0; i < eyes; i++) {
        const at = x + (i - (eyes - 1) / 2) * ((wide * 1.5) / Math.max(eyes, 2));
        shape('#FFFFFF', () => pen.arc(at, y - high * 0.3, 38, 0, 7));
        shape('#1E2A5A', () => pen.arc(at, y - high * 0.27, 19, 0, 7));
      }
      shape('#1E2A5A', () => pen.arc(x, y + high * 0.15, 70, 0, Math.PI));
    }
    return { name: `${name}.png`, base64: canvas.toDataURL('image/png').split(',')[1] };
  }), paintings);
  return files.map(({ name, base64 }) => ({ name, mimeType: 'image/png', buffer: Buffer.from(base64, 'base64') }));
}

/** Adds the files to the library and waits until each has its line in the list of new things. */
export async function addFiles(page: Page, files: Awaited<ReturnType<typeof paint>>) {
  await page.getByRole('link', { name: 'Library' }).click();
  const chooser = page.waitForEvent('filechooser');
  await button(page, 'Add files').first().click();
  await (await chooser).setFiles(files);
  await expect(page.getByRole('heading', { level: 1, name: 'New things' })).toBeVisible();
  await expect(page.locator('.library-names tbody')).toHaveCount(files.length);
}

/** Gives a new thing its names in the other languages. */
export async function nameIt(page: Page, name: string, { fr, ar }: { fr: string; ar: string }) {
  const row = page.locator('.library-names tbody').filter({ has: page.locator(`input[lang=en][value="${name}"]`) });
  await row.locator('input[lang=fr]').fill(fr);
  await row.locator('input[lang=ar]').fill(ar);
}

/** Puts a new thing on its shelf. What it is follows from that: on the shelf of the characters stands a character. */
export async function shelve(page: Page, name: string, category: string) {
  const row = page.locator('.library-names tbody').filter({ has: page.locator(`input[lang=en][value="${name}"]`) });
  // The long list of shelves is only made when somebody comes to it.
  await row.getByRole('combobox').focus();
  await row.getByRole('combobox').selectOption({ label: category });
}

/** Says for all new things at once whose they are, and that they are ready. */
export async function makeReady(page: Page, count: number) {
  const form = page.locator('.library-for-all');
  await form.locator('label').filter({ hasText: 'Our own' }).click();
  await form.locator('label').filter({ hasText: 'Ready' }).click();
  await button(form, new RegExp(`^Change ${count} things?$`)).click();
  await expect(page.getByText(new RegExp(`^${count} things? changed$`))).toBeVisible();
}

/** Publishes everything that is ready, and says the number of the release. */
export async function publish(page: Page, title: string): Promise<number> {
  await page.getByRole('link', { name: 'Releases', exact: true }).click();
  const start = button(page, /^Publish release \d+$/);
  await expect(start).toBeEnabled();
  const release = Number(/\d+/.exec(await start.innerText())![0]);
  // The portal suggests a title of its own first.
  const words = page.locator('.release-words input').first();
  await expect(words).not.toHaveValue('');
  await words.fill(title);
  await expect(words).toHaveValue(title);
  await start.click();
  await button(page.getByRole('dialog'), 'Publish now').click();
  await expect(page.getByRole('dialog').getByText(`Release ${release} is out`)).toBeVisible();
  await button(page.getByRole('dialog'), 'Done').click();
  return release;
}
