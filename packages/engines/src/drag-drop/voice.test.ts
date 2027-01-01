// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { Resource } from '@zero1/core';
import { useNames } from './voice.ts';

/** A voice that talks until it is told that the word is over. */
function slowVoice() {
  const said: string[] = [];
  let over = () => {};
  const api = { sayResource: ({ id }: Resource) => (said.push(id), new Promise<void>((resolve) => (over = resolve))) };
  const env = { resource: (id: string) => ({ id }) as Resource, speed: 1 as const, held: false };
  const { result, rerender } = renderHook((held: boolean) => useNames({ ...env, held }, api as never), { initialProps: false });
  return { said, names: () => result.current, menu: (held: boolean) => rerender(held), wordIsOver: () => act(async () => over()) };
}

it('says the second name after the first one, but not behind a menu', async () => {
  const { said, names, menu, wordIsOver } = slowVoice();
  void names().say('milk', 'cow');
  await wordIsOver();
  expect(said).toEqual(['milk', 'cow']);
  void names().say('egg', 'hen');
  menu(true);
  await wordIsOver();
  expect(said).toEqual(['milk', 'cow', 'egg']);
});

it('leaves out a name instead of cutting off the one that is being said', async () => {
  const { said, names, wordIsOver } = slowVoice();
  names().sayUnlessBusy('milk');
  names().sayUnlessBusy('egg');
  expect(said).toEqual(['milk']);
  await wordIsOver();
  names().sayUnlessBusy('honey');
  expect(said).toEqual(['milk', 'honey']);
});
