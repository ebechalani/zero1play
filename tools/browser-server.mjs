// Keeps one headless Chrome running for tools/shot.mjs and tools/sheet.mjs.
import { chromium } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CHANNEL, ENDPOINT_FILE, LAUNCH_ARGS } from './lib/browser.mjs';

const server = await chromium.launchServer({ channel: CHANNEL, args: LAUNCH_ARGS, host: '127.0.0.1' });
mkdirSync(dirname(ENDPOINT_FILE), { recursive: true });
writeFileSync(ENDPOINT_FILE, server.wsEndpoint());
console.log('shared browser ready');
const stop = async () => {
  rmSync(ENDPOINT_FILE, { force: true });
  await server.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
