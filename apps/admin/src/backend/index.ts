import type { AdminBackend } from '@zero1/core';

/** Supabase when it is configured, otherwise the local content server in demo mode. */
export async function createBackend(): Promise<AdminBackend> {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env;
  if (url && key) return (await import('./supabase.ts')).createSupabaseBackend(url, key);
  return (await import('./demo.ts')).createDemoBackend();
}
