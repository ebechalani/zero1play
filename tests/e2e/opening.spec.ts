// The first seconds of the app. Children touch what they see at once.
import { expect, test } from '@playwright/test';
import { newComputer } from './computers.ts';
import { openInternet } from './internet.ts';

test('a touch counts from the moment a button can be seen', async () => {
  const internet = await openInternet();
  const computer = await newComputer('early');
  try {
    const { page } = computer;
    const language = page.locator('.welcome-language', { hasText: 'English' });
    // The welcome screen is still coming in when its buttons begin to take touches.
    await page.waitForFunction(
      () => {
        const first = document.querySelector('.welcome-language');
        return first && getComputedStyle(first).pointerEvents !== 'none';
      },
      null,
      { polling: 'raf' },
    );
    const { x, y, width, height } = (await language.boundingBox())!;
    // A finger lands somewhere on the button and rests for a moment.
    await page.mouse.move(x + width * 0.3, y + height * 0.6);
    await page.mouse.down();
    await page.waitForTimeout(90);
    await page.mouse.up();
    await expect(page.locator('.companion')).toHaveCount(2);
    expect(computer.errors).toEqual([]);
  } finally {
    await computer.close();
    await internet.close();
  }
});
