import { createContentServer } from './server.ts';
import { openWorkspace, PORT } from './workspace.ts';

const { database, files, key } = await openWorkspace();
if (database.admins.count() === 0) {
  console.error('The demo content is not set up yet. Run "npm run setup" first.');
  process.exit(1);
}
await files.removeOldPreviews();
const server = createContentServer({ database, files, signingKey: key });
// Only this computer can reach the demo server. It is not meant for the internet.
server.listen(PORT, '127.0.0.1', () => console.log(`Zero1 content server (demo mode) on http://localhost:${PORT}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      database.close();
      process.exit(0);
    });
    server.closeAllConnections();
  });
}
