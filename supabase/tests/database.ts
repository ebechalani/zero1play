import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const folder = fileURLToPath(new URL('../migrations/', import.meta.url));

/** The parts of a Supabase project that our migrations rely on. */
const PLATFORM = `
  create role anon nologin noinherit;
  create role authenticated nologin noinherit;
  create role service_role nologin noinherit bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users (id), status text);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, unique (bucket_id, name));
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
`;
/** Older projects give everybody every right to new tables, so ours have to take them away. */
const GENEROUS = `
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export interface Someone {
  id: string;
  email: string;
}

/**
 * A real Postgres with our migrations, and helpers to act as different people. In a
 * strict project nobody has a right that our migrations do not give.
 */
export async function openDatabase({ strict = false } = {}) {
  const db = new PGlite();
  await db.exec(strict ? PLATFORM : PLATFORM + GENEROUS);
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(folder + file, 'utf8'));
  }
  const addUser = async (email: string): Promise<Someone> => {
    const { rows } = await db.query<Someone>('insert into auth.users (email) values ($1) returning id, email', [email]);
    return rows[0];
  };
  /** Runs statements with the rights and identity of somebody, the way PostgREST does. */
  const as = async <T>(who: Someone | 'anon' | 'service', run: (query: <R>(sql: string, params?: readonly unknown[]) => Promise<R[]>) => Promise<T>, aal = 'aal1'): Promise<T> => {
    const role = who === 'anon' ? 'anon' : who === 'service' ? 'service_role' : 'authenticated';
    const claims = typeof who === 'string' ? { role } : { role, sub: who.id, email: who.email, aal };
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
      await tx.exec(`set local role ${role}`);
      return run(async <R>(sql: string, params: readonly unknown[] = []) => (await tx.query<R>(sql, [...params])).rows);
    }) as Promise<T>;
  };
  return { db, addUser, as };
}
