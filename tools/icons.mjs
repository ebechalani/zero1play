// Makes every icon of the apps from the one drawing in packages/art/src/mascots/logo.ts.
// Run it again after that drawing has changed:  node tools/icons.mjs
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appIconSvg } from '../packages/art/src/mascots/logo.ts';
import { withBrowser } from './lib/browser.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PLAY = join(ROOT, 'apps', 'play');
const ICONS = join(PLAY, 'public', 'icons');
const square = appIconSvg();
const rounded = appIconSvg({ rounded: true });

const ANDROID = join(PLAY, 'native', 'android', 'app', 'src', 'main', 'res');
const APPLE = join(PLAY, 'native', 'ios', 'App', 'App', 'Assets.xcassets');
const bare = appIconSvg({ bare: true });

/** Drawing, size of the picture, path, and optionally what share of the picture the drawing takes up, in the middle. */
const files = [
  // Browser tabs and the installed web app show the icon as it is.
  [rounded, 32, join(ICONS, 'icon-32.png')],
  [rounded, 192, join(ICONS, 'icon-192.png')],
  [rounded, 512, join(ICONS, 'icon-512.png')],
  [rounded, 32, join(ROOT, 'apps', 'admin', 'public', 'icon-32.png')],
  // iPads and Android cut the corners themselves, so the colour has to reach them.
  [square, 180, join(ICONS, 'icon-180.png')],
  [square, 512, join(ICONS, 'icon-maskable-512.png')],
];
const desktop = join(PLAY, 'src-tauri', 'icon-1024.png');
files.push([rounded, 1024, desktop]);

// The App Store refuses icons with transparency, so this one is painted on the sky.
files.push([square, 1024, join(APPLE, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), { solid: true }]);
files.push([bare, 1366, join(APPLE, 'Splash.imageset', 'splash.png'), { solid: true, share: 0.3 }]);
// Android cuts its icon out of the middle 72 of 108 points, and moves the layers against each other.
for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  files.push([bare, 108 * scale, join(ANDROID, `mipmap-${density}`, 'ic_launcher_foreground.png'), { share: 72 / 108 }]);
}

await withBrowser(async (browser) => {
  for (const [svg, size, path, { solid = false, share = 1 } = {}] of files) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const drawn = size * share;
    await page.setContent(
      `<style>html,body{margin:0;background:${solid ? '#BDE6FF' : 'transparent'}}img{position:absolute;inset:0;margin:auto;width:${drawn}px;height:${drawn}px}</style><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`,
    );
    await page.locator('img').evaluate((image) => image.decode());
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, await page.screenshot({ omitBackground: !solid }));
    await page.close();
  }
});

// Windows, macOS and Linux need their own formats, which the Tauri tool writes. It also writes some for stores that we do not use.
execFileSync(process.execPath, [join(ROOT, 'node_modules', '@tauri-apps', 'cli', 'tauri.js'), 'icon', desktop, '--output', join(PLAY, 'src-tauri', 'icons')], { stdio: 'ignore' });
const made = join(PLAY, 'src-tauri', 'icons');
for (const name of await readdir(made)) if (/^(android|ios|Square|StoreLogo)/.test(name)) await rm(join(made, name), { recursive: true });
console.log(`${files.length} pictures and the icons of the desktop apps are ready.`);
