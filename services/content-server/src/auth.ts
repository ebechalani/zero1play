import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { AdminError, type AdminUser } from '@zero1/core';
import type { AdminRow, ContentDatabase } from './database.ts';

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, length: number, options: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SESSION_HOURS = 12;
const FREE_TRIES = 5;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 32, COST);
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function matches(password: string, stored: string): Promise<boolean> {
  const [, N, r, p, salt, key] = stored.split('$');
  const expected = Buffer.from(key, 'base64');
  const actual = await scrypt(password, Buffer.from(salt, 'base64'), expected.length, { ...COST, N: Number(N), r: Number(r), p: Number(p) });
  return timingSafeEqual(actual, expected);
}

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
const toUser = ({ id, email, name }: AdminRow): AdminUser => ({ id, email, name });

export function createAuth(database: ContentDatabase, now: () => number = Date.now) {
  const failures = new Map<string, { count: number; until: number }>();
  // Compared when the address is unknown, so both cases take equally long.
  const decoy = hashPassword(randomBytes(12).toString('hex'));

  return {
    /** Returns a session token. The database only stores its hash. */
    async signIn(email: string, password: string, client: string): Promise<{ user: AdminUser; token: string; maxAge: number }> {
      const keys = [`mail:${email.toLowerCase()}`, `client:${client}`];
      const wait = Math.max(0, ...keys.map((key) => (failures.get(key)?.until ?? 0) - now()));
      if (wait > 0) throw new AdminError('too-many-attempts', `Too many attempts. Try again in ${Math.ceil(wait / 1000)} seconds.`);
      const admin = database.admins.byEmail(email);
      const correct = await matches(password, admin?.password ?? (await decoy));
      if (!admin || !correct) {
        for (const key of keys) {
          const count = (failures.get(key)?.count ?? 0) + 1;
          failures.set(key, { count, until: count < FREE_TRIES ? 0 : now() + Math.min(15 * 60, 15 * 2 ** (count - FREE_TRIES)) * 1000 });
        }
        throw new AdminError('wrong-credentials', 'The e-mail address or the password is not correct.');
      }
      keys.forEach((key) => failures.delete(key));
      const token = randomBytes(32).toString('base64url');
      const maxAge = SESSION_HOURS * 3600;
      database.sessions.add(tokenHash(token), admin.id, now() + maxAge * 1000);
      database.log(admin.name, 'sign-in');
      return { user: toUser(admin), token, maxAge };
    },
    user(token: string | undefined): AdminUser | null {
      const admin = token ? database.sessions.admin(tokenHash(token)) : undefined;
      return admin ? toUser(admin) : null;
    },
    signOut(token: string | undefined) {
      if (token) database.sessions.remove(tokenHash(token));
    },
  };
}
export type Auth = ReturnType<typeof createAuth>;
