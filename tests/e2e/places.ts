import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = fileURLToPath(new URL('../..', import.meta.url));
/** What `npm run setup` has prepared. */
export const DEMO = process.env.ZERO1_DATA ?? join(REPO, 'services', 'content-server', '.data');

const WORK = join(REPO, '.artifacts', 'e2e');
export const PLAY_FILES = join(WORK, 'play');
export const ADMIN_FILES = join(WORK, 'admin');
/** The content of the test internet: a fresh copy of the demo for every file of tests. */
export const CONTENT_DATA = join(WORK, 'content');
/** One folder for each computer, with the browser profile of the person who uses it. */
export const COMPUTERS = join(WORK, 'computers');

export const PLAY_PORT = 4273;
export const ADMIN_PORT = 4274;
export const CONTENT_PORT = 4210;
export const PLAY_URL = `http://localhost:${PLAY_PORT}`;
export const ADMIN_URL = `http://localhost:${ADMIN_PORT}`;
export const CONTENT_URL = `http://localhost:${CONTENT_PORT}/content`;
