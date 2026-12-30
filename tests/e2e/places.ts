import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = fileURLToPath(new URL('../..', import.meta.url));
/** What `npm run setup` has prepared. */
export const DEMO = process.env.ZERO1_DATA ?? join(REPO, 'services', 'content-server', '.data');

/** Runs at the same time need folders and addresses of their own: `E2E_LANE=1`, `E2E_LANE=2` and so on. */
const LANE = Number(process.env.E2E_LANE ?? 0);
const WORK = join(REPO, '.artifacts', LANE ? `e2e-${LANE}` : 'e2e');
/** What Playwright keeps about tests that have failed. */
export const RESULTS = LANE ? join(WORK, 'results') : join(REPO, 'test-results');
export const PLAY_FILES = join(WORK, 'play');
export const ADMIN_FILES = join(WORK, 'admin');
/** The content of the test internet: a fresh copy of the demo for every file of tests. */
export const CONTENT_DATA = join(WORK, 'content');
/** One folder for each computer, with the browser profile of the person who uses it. */
export const COMPUTERS = join(WORK, 'computers');

export const PLAY_PORT = 4273 + 100 * LANE;
export const ADMIN_PORT = 4274 + 100 * LANE;
export const CONTENT_PORT = 4210 + 100 * LANE;
export const PLAY_URL = `http://localhost:${PLAY_PORT}`;
export const ADMIN_URL = `http://localhost:${ADMIN_PORT}`;
export const CONTENT_URL = `http://localhost:${CONTENT_PORT}/content`;
