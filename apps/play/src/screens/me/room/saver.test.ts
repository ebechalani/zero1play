import { expect, it, vi } from 'vitest';
import { createSaver } from './saver.ts';

const settled = () => new Promise((resolve) => setTimeout(resolve));

it('saves one after the other, and skips what was replaced while it waited', async () => {
  const open: (() => void)[] = [];
  const write = vi.fn<(value: number) => Promise<void>>(() => new Promise((resolve) => open.push(resolve)));
  const save = createSaver(write, () => {});
  save(1);
  save(2);
  save(3);
  expect(write.mock.calls).toEqual([[1]]);
  open[0]();
  await settled();
  expect(write.mock.calls).toEqual([[1], [3]]);
  open[1]();
  await settled();
  save(4);
  expect(write).toHaveBeenLastCalledWith(4);
});

it('tells about a failure, unless something newer is about to be saved', async () => {
  const failed = vi.fn();
  const write = vi.fn((value: string) => (value.startsWith('bad') ? Promise.reject(new Error(value)) : Promise.resolve()));
  const save = createSaver(write, failed);
  save('bad one');
  save('good');
  await settled();
  expect(failed).not.toHaveBeenCalled();
  save('bad two');
  await settled();
  expect(failed).toHaveBeenCalledOnce();
  save('good');
  await settled();
  expect(write).toHaveBeenLastCalledWith('good');
});
