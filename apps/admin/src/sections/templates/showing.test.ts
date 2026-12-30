import { beforeAll, describe, expect, it } from 'vitest';
import { zTemplate, zWorld, type EngineLogic, type SaveInput, type Template } from '@zero1/core';
import { ENGINES } from '@zero1/engines/logic.ts';
import type { Workspace } from '../../app/workspace.ts';
import { game, openWorkspace, picture, words } from '../../test-kit.tsx';
import { coverOf, shelvesFor } from './showing.ts';

const memory = ENGINES.memory as EngineLogic;
const template = (id: string, pairing: string, more: object = {}): Template => zTemplate.parse({ id, engineId: 'memory', name: words(id), description: {}, group: 'matching', preset: { pairing }, ...more });
const save = (kind: SaveInput['kind'], data: { id: string }) => ({ kind, id: data.id, data, status: 'published', inCore: true, baseVersion: null }) as SaveInput;
const ready = (id: string, more: object) => ({ ...game(id, ['cow', 'duck'], more), status: 'published' }) as SaveInput;

let workspace: Workspace;
beforeAll(async () => {
  const world = (id: string, order: number) => save('world', zWorld.parse({ id, name: words(id), tagline: {}, order, palette: { primary: '#000000', secondary: '#000000', accent: '#000000' }, backgroundId: null, music: null }));
  workspace = await openWorkspace([
    ...['cow', 'duck', 'sheep', 'horse', 'lion', 'monkey'].map((id) => picture(id)),
    world('first', 0),
    world('second', 1),
    save('template', template('memory-pictures', 'same')),
    save('template', template('memory-shadows', 'shadow')),
    ready('far', { worldId: 'second' }),
    ready('near', { worldId: 'first' }),
    ready('nowhere', {}),
    ready('french', { worldId: 'first', languages: ['fr'] }),
    ready('own', { worldId: 'second', templateId: 'template_mine' }),
    ready('shadows', { config: { pairing: 'shadow', items: ['cow', 'duck'] } }),
    game('draft', ['cow', 'duck']),
  ]);
});

describe('shelvesFor', () => {
  const ids = (one?: Template) => shelvesFor(workspace.library, memory, 'en', one).map(({ variant, games }) => [variant, ...games.map(({ id }) => id)]);

  it('has every variant for the levels, and leaves out what nobody can play yet', () => {
    expect(ids()).toEqual([
      ['same', 'near', 'far', 'own', 'nowhere', 'french'],
      ['shadow', 'shadows'],
    ]);
  });
  it('begins with the games of the template and keeps to its variant', () => {
    expect(ids(template('template_mine', 'same'))[0].slice(0, 3)).toEqual(['same', 'own', 'near']);
    expect(ids(template('x', 'shadow'))).toEqual([['shadow', 'shadows']]);
    expect(ids(template('x', 'word'))).toEqual([]);
  });
});

it('lends the pictures of a built-in template to one that was made here', () => {
  const cover = (one: Template) => coverOf(one, workspace);
  expect(cover(template('memory-shadows', 'shadow'))).toMatchObject({ config: { items: ['lion', 'monkey'] } });
  expect(cover(template('template_a', 'shadow'))).toMatchObject({ config: { items: ['lion', 'monkey'] } });
  expect(cover(template('template_b', 'word'))).toMatchObject({ config: { items: ['cow', 'duck', 'sheep', 'horse'] } });
  expect(cover(template('template_c', 'same', { engineId: 'later' }))).toBeNull();
});
