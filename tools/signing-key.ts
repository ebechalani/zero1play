// Makes the key that content releases are signed with. The apps know its public half and
// refuse everything that was not signed with the private half.
//   npm run signing-key                      writes zero1-signing-key.json into this folder
//   npm run signing-key -- D:/keys/key.json  writes it somewhere else
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createSigningKey } from '@zero1/core';

const path = resolve(process.argv[2] ?? 'zero1-signing-key.json');
const { keyId, publicKey, privateKey } = await createSigningKey();
try {
  // Never replaces a key: without the old one, the installed apps could not be reached any more.
  await writeFile(path, JSON.stringify({ keyId, privateKey }), { flag: 'wx', mode: 0o600 });
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  console.error(`${path} exists already. Move it to a safe place first.`);
  process.exit(1);
}
console.log(`The private key is in ${path}.
Keep a copy in a password manager, enter it as the secret ZERO1_SIGNING_KEY, and delete the file.
Whoever has it can publish content to every app.

The public key goes into apps/play/.env.production. It is not secret:
VITE_CONTENT_KEYS=${JSON.stringify({ [keyId]: publicKey })}`);
