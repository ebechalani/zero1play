import { check, runChecks } from '@zero1/engine-sdk/harness/driver.mjs';
const watch = () => { let old = ''; const t0 = performance.now(); const look = () => { const s = document.querySelector('.sd-stage'); if (s) { const now = `${s.clientWidth}x${s.clientHeight} squares ${document.querySelectorAll('.sd-square').length}`; if (now !== old) console.log('SIZE', Math.round(performance.now() - t0), now); old = now; } requestAnimationFrame(look); }; look(); };
const P = [['h', 'demo=engines/sudoku/sudoku&name=Numbers&bare=1&level=3&round=2'], ['p', 'demo=player/games&name=Play&activity=the-number-square&level=3&round=2']];
for (const [n, url] of P) check(n, url, async ({ page }) => { page.on('console', (m) => m.text().includes('SIZE') && console.log(n, m.text())); await page.addInitScript(watch); await page.reload(); await page.waitForTimeout(4000); }, { viewport: { width: 390, height: 844 } });
await runChecks();
