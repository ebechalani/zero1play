const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

/** Short, readable, unique id: `act_7k2m9x4hq3ab`. */
export function newId(prefix: string, length = 14): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = '';
  for (const byte of bytes) out += ALPHABET[byte % ALPHABET.length];
  return `${prefix}_${out}`;
}

/** Turns a title into a safe file name: "Farm Animals" becomes `Farm_Animals`. Keeps Arabic and accents. */
export function safeFileName(title: string, fallback = 'Zero1_Activity'): string {
  const cleaned = title
    // eslint-disable-next-line no-control-regex -- no system allows them in a name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 80);
  return cleaned || fallback;
}

export function nowIso(): string {
  return new Date().toISOString();
}
