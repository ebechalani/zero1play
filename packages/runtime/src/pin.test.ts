import { createMemoryStorage, StorageFullError, type ZeroStorage } from '@zero1/core';
import { guardStorage } from '@zero1/core/content/test-kit.ts';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createPin, createPinGuard, grownUpQuestion, isValidPin, zPinRecord, type PinRecord } from './pin.ts';

let record: PinRecord;
beforeAll(async () => {
  record = await createPin('2580');
});

/** A device with a clock that only moves when we say so. */
function createDoor(storage: ZeroStorage = createMemoryStorage()) {
  const clock = { now: 1_800_000_000_000 };
  const guard = () => createPinGuard(storage, () => clock.now);
  return { storage, clock, guard, wait: (seconds: number) => void (clock.now += seconds * 1000) };
}
const guess = async (guard: ReturnType<typeof createPinGuard>, times: number) => {
  const pauses = [];
  for (let i = 0; i < times; i++) {
    const answer = await guard.check('0000', record);
    pauses.push(answer.ok ? 'open' : answer.waitSeconds);
  }
  return pauses;
};

describe('the code', () => {
  it('has four digits and is never stored as it is', async () => {
    expect(['1234', '0000'].every(isValidPin)).toBe(true);
    expect(['', '123', '12345', '12a4', ' 1234', '1234\n', '١٢٣٤'].some(isValidPin)).toBe(false);
    await expect(createPin('12')).rejects.toThrow(RangeError);
    expect(JSON.stringify(record)).not.toContain('2580');
    expect(zPinRecord.parse(JSON.parse(JSON.stringify(record)))).toEqual(record);
    expect((await createPin('2580')).hash).not.toBe(record.hash);
  });

  it('opens the door, and only the right one does', async () => {
    const guard = createDoor().guard();
    expect(await guard.check('2581', record)).toEqual({ ok: false, waitSeconds: 0 });
    expect(await guard.check('2580', record)).toEqual({ ok: true });
  });
});

describe('guessing', () => {
  it('gets slower and slower', async () => {
    const { guard: start, wait } = createDoor();
    const guard = start();
    expect(await guess(guard, 4)).toEqual([0, 0, 0, 15]);
    for (const [seconds, next] of [[15, 30], [30, 60], [60, 300], [300, 300]]) {
      wait(seconds - 1);
      // Not even the right code opens during a pause, or guessing would go on.
      expect(await guard.check('2580', record)).toEqual({ ok: false, waitSeconds: 1 });
      wait(1);
      expect(await guard.waitSeconds()).toBe(0);
      expect(await guess(guard, 1)).toEqual([next]);
    }
  });

  it('is not faster after a restart', async () => {
    const { guard, wait } = createDoor();
    await guess(guard(), 4);
    wait(5);
    expect(await guard().waitSeconds()).toBe(10);
    wait(10);
    expect(await guess(guard(), 1)).toEqual([30]);
  });

  it('is not faster when many codes are tried at once', async () => {
    const guard = createDoor().guard();
    const answers = await Promise.all(['0000', '1111', '2222', '3333', '4444', '2580'].map((pin) => guard.check(pin, record)));
    expect(answers.map((answer) => (answer.ok ? 'open' : answer.waitSeconds))).toEqual([0, 0, 0, 15, 15, 15]);
  });

  it('is forgiven once the right code was there, or a grown-up has answered the question', async () => {
    const { storage, guard: start } = createDoor();
    const guard = start();
    await guess(guard, 3);
    await guard.check('2580', record);
    expect(await storage.kv.get('pin-guard')).toBeUndefined();
    expect(await guess(guard, 4)).toEqual([0, 0, 0, 15]);
    await guard.reset();
    expect(await guard.waitSeconds()).toBe(0);
    expect(await guess(guard, 1)).toEqual([0]);
  });

  it('never locks a grown-up out for longer than the longest pause, whatever happens to the clock', async () => {
    const { clock, guard, wait } = createDoor();
    await guess(guard(), 4);
    clock.now -= 365 * 86_400_000;
    const later = guard();
    expect(await later.waitSeconds()).toBe(300);
    wait(300);
    expect(await later.check('2580', record)).toEqual({ ok: true });
  });

  it.each([['a word'], [{ failures: 'many', until: null }], [{ failures: -1, until: 5 }], [null]])('starts fresh when the count is damaged: %j', async (saved) => {
    const { storage, guard } = createDoor();
    await storage.kv.set('pin-guard', saved);
    expect(await guard().waitSeconds()).toBe(0);
    expect(await guess(guard(), 1)).toEqual([0]);
  });
});

describe('a full device', () => {
  it('neither locks the grown-up out nor lets children guess on', async () => {
    const full = () => {
      throw new StorageFullError();
    };
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const guard = createDoor(guardStorage(createMemoryStorage(), (call) => (call === 'kv.get' ? undefined : full()))).guard();
    expect(await guess(guard, 5)).toEqual([0, 0, 0, 15, 15]);
    await guard.reset();
    expect(await guard.check('2580', record)).toEqual({ ok: true });
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });
});

it('asks grown-ups something that children cannot do yet', () => {
  expect(grownUpQuestion(() => 0)).toEqual({ a: 6, b: 12, answer: 72 });
  expect(grownUpQuestion(() => 0.999)).toEqual({ a: 9, b: 18, answer: 162 });
});
