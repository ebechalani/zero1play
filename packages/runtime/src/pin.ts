// The optional code in front of Create, My Activities and the settings. It keeps
// children out of the teacher tools of a shared device. It is not a login.
import { fromBase64Url, toBase64Url, type ZeroStorage } from '@zero1/core';
import { createQueue } from '@zero1/core/storage/queue.ts';
import { z } from 'zod';

/** Bytes as base64url. No number of bytes ends with a single character of its own. */
const zBytes = z.string().regex(/^[\w-]+$/).refine((text) => text.length % 4 !== 1);
export const zPinRecord = z.object({ salt: zBytes, hash: zBytes, iterations: z.number().int().min(1).max(10_000_000) });
export type PinRecord = z.infer<typeof zPinRecord>;

const ITERATIONS = 210_000;
export const PIN_LENGTH = 4;
/** Tries before the first pause, and how long the pauses get. */
const FREE_TRIES = 4;
const PAUSES_SEC = [15, 30, 60, 300];
const LONGEST_PAUSE_MS = Math.max(...PAUSES_SEC) * 1000;

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return toBase64Url(new Uint8Array(bits));
}

export const isValidPin = (pin: string) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);

export async function createPin(pin: string): Promise<PinRecord> {
  if (!isValidPin(pin)) throw new RangeError(`A code has ${PIN_LENGTH} digits.`);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toBase64Url(salt), hash: await derive(pin, salt, ITERATIONS), iterations: ITERATIONS };
}

export type PinCheck = { ok: true } | { ok: false; waitSeconds: number };

const NO_GUESSES = { failures: 0, until: 0 };
const zGuesses = z.object({ failures: z.number().int().min(0), until: z.number() }).catch(NO_GUESSES);
type Guesses = z.infer<typeof zGuesses>;

/** Checks codes and slows down guessing. The count survives a restart. */
export function createPinGuard(storage: ZeroStorage, now: () => number = Date.now) {
  const KEY = 'pin-guard';
  // One guess after the other, so that nobody gets around a pause by guessing quickly.
  const inTurn = createQueue();
  // Kept here as well, because a full device must neither lock out the grown-up nor let children guess on.
  let known: Guesses | null = null;

  const read = async (): Promise<Guesses> => {
    known ??= zGuesses.parse(await storage.kv.get(KEY));
    // A clock that was set back would turn a short pause into one of hours.
    if (known.until > now() + LONGEST_PAUSE_MS) known = { ...known, until: now() + LONGEST_PAUSE_MS };
    return known;
  };
  const write = async (guesses: Guesses) => {
    known = guesses;
    const saved = guesses.failures > 0 ? storage.kv.set(KEY, guesses) : storage.kv.delete(KEY);
    await saved.catch((error: unknown) => console.error('The number of wrong codes could not be saved.', error));
  };
  const remaining = ({ until }: Guesses) => Math.max(0, Math.ceil((until - now()) / 1000));

  return {
    waitSeconds: (): Promise<number> => inTurn(KEY, async () => remaining(await read())),
    check: (pin: string, record: PinRecord): Promise<PinCheck> =>
      inTurn(KEY, async () => {
        const guesses = await read();
        const wait = remaining(guesses);
        if (wait > 0) return { ok: false, waitSeconds: wait };
        if ((await derive(pin, fromBase64Url(record.salt), record.iterations)) === record.hash) {
          await write(NO_GUESSES);
          return { ok: true };
        }
        const failures = guesses.failures + 1;
        const pause = failures < FREE_TRIES ? 0 : PAUSES_SEC[Math.min(failures - FREE_TRIES, PAUSES_SEC.length - 1)];
        await write({ failures, until: now() + pause * 1000 });
        return { ok: false, waitSeconds: pause };
      }),
    /** Forgets wrong guesses, once a grown-up has shown who they are. */
    reset: (): Promise<void> => inTurn(KEY, () => write(NO_GUESSES)),
  };
}
export type PinGuard = ReturnType<typeof createPinGuard>;

export interface GrownUpQuestion {
  a: number;
  b: number;
  answer: number;
}
/** Asked instead of the code when it was forgotten, and before leaving the app's safe area. */
export function grownUpQuestion(random: () => number = Math.random): GrownUpQuestion {
  const a = 6 + Math.floor(random() * 4);
  const b = 12 + Math.floor(random() * 7);
  return { a, b, answer: a * b };
}
