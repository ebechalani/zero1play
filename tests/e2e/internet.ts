// The website, the portal and the content server, all in this process. The whole
// internet can be switched off: then nobody answers any more, as with a pulled cable.
import { createReadStream } from 'node:fs';
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { createServer, type RequestListener, type Server } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createContentServer } from '../../services/content-server/src/server.ts';
import { openWorkspace } from '../../services/content-server/src/workspace.ts';
import { ADMIN_FILES, ADMIN_PORT, CONTENT_DATA, CONTENT_PORT, DEMO, PLAY_FILES, PLAY_PORT } from './places.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/** Serves a folder the way a plain web host does. */
const folder = (root: string): RequestListener => async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname));
  const file = join(root, path.endsWith('\\') || path.endsWith('/') ? join(path, 'index.html') : path);
  const found = file.startsWith(root) && (await stat(file).catch(() => null))?.isFile();
  if (!found) return void response.writeHead(404).end();
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
  createReadStream(file).pipe(response);
};

export interface Internet {
  /** Every request that has reached a server, as `<port><path>`. */
  requests: string[];
  up(): Promise<void>;
  down(): Promise<void>;
  /** Stops for good and forgets the content. */
  close(): Promise<void>;
}

export async function openInternet(): Promise<Internet> {
  // A copy in one step, even while the demo server is running.
  await rm(CONTENT_DATA, { recursive: true, force: true });
  await mkdir(CONTENT_DATA, { recursive: true });
  const demo = new DatabaseSync(join(DEMO, 'content.db'));
  demo.prepare('VACUUM INTO ?').run(join(CONTENT_DATA, 'content.db'));
  demo.close();
  await cp(join(DEMO, 'signing-key.json'), join(CONTENT_DATA, 'signing-key.json'));
  await cp(join(DEMO, 'public'), join(CONTENT_DATA, 'public'), { recursive: true });

  const { database, files, key } = await openWorkspace(CONTENT_DATA);
  const content = createContentServer({ database, files, signingKey: key });
  const answer: RequestListener = (request, response) => void content.emit('request', request, response);
  const portal = folder(ADMIN_FILES);
  const requests: string[] = [];
  const listen = (port: number, handler: RequestListener) => {
    const server = createServer((request, response) => {
      requests.push(`${port}${request.url}`);
      handler(request, response);
    });
    return new Promise<Server>((resolve, reject) => server.once('error', reject).listen(port, 'localhost', () => resolve(server)));
  };

  let servers: Server[] = [];
  const internet: Internet = {
    requests,
    async up() {
      servers = await Promise.all([
        listen(PLAY_PORT, folder(PLAY_FILES)),
        // The portal reaches its server at its own address, as in the demo.
        listen(ADMIN_PORT, (request, response) => (/^\/(api|content)\//.test(request.url ?? '') ? answer : portal)(request, response)),
        listen(CONTENT_PORT, answer),
      ]);
    },
    async down() {
      const running = servers;
      servers = [];
      await Promise.all(
        running.map((server) => {
          const closed = new Promise<void>((resolve) => server.close(() => resolve()));
          server.closeAllConnections();
          return closed;
        }),
      );
    },
    async close() {
      await internet.down();
      database.close();
    },
  };
  await internet.up();
  return internet;
}
