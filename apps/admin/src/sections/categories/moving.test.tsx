// @vitest-environment happy-dom
// Something goes away, and the things in it need a new place. Meanwhile somebody else works on the same things.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, expect, it } from 'vitest';
import { zAttribute, zCategory, type SaveInput } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { PortalProvider } from '../../app/context.tsx';
import type { Workspace } from '../../app/workspace.ts';
import { openWorkspace, picture, words } from '../../test-kit.tsx';
import { Screen as CategoryScreen } from './Category.tsx';
import { Screen as FactScreen } from './Fact.tsx';

afterEach(cleanup);

const published = (kind: 'category' | 'attribute', data: { id: string }) => ({ kind, id: data.id, data, status: 'published', inCore: true, baseVersion: null }) as SaveInput;
const category = (id: string, order: number, parts: string[] = []) =>
  published('category', zCategory.parse({ id, name: words(id), order, color: '#22c55e', subcategories: parts.map((part) => ({ id: part, name: words(part) })) }));

function show(workspace: Workspace, address: string) {
  const routes = [
    { path: '/categories/category/:id', element: <CategoryScreen /> },
    { path: '/categories/fact/:id', element: <FactScreen /> },
    { path: '*', element: <p>The list</p> },
  ];
  render(
    <LocaleProvider lang="en">
      <UiProvider>
        <PortalProvider workspace={workspace} user={{ id: 'a1', email: 'one@example.test', name: 'One' }} signOut={async () => {}}>
          <LibraryProvider library={workspace.library}>
            <main className="portal-page">
              <RouterProvider router={createMemoryRouter(routes, { initialEntries: [address] })} />
            </main>
          </LibraryProvider>
        </PortalProvider>
      </UiProvider>
    </LocaleProvider>,
  );
}
const dialog = async (title: string) => within((await screen.findByText(title)).closest('dialog')!);
/** What is really saved, and not only what this page knows. */
const saved = async ({ backend }: Workspace) => new Map((await backend.list('resource')).map(({ id, data }) => [id, data]));

/** The page of the toys, with the question where a doll should go before the category is deleted. */
async function askWhereToGo() {
  const workspace = await openWorkspace([category('toys', 0), category('house', 1), picture('doll', { category: 'toys' }), picture('lamp', { category: 'house' })]);
  show(workspace, '/categories/category/toys');
  fireEvent.click(screen.getByRole('button', { name: 'More' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
  const question = await dialog('Delete “toys”?');
  return { workspace, go: () => fireEvent.click(question.getByRole('button', { name: /move/i })) };
}

it('takes everything along that is in a category by the time it goes', async () => {
  const { workspace, go } = await askWhereToGo();
  await workspace.backend.save(picture('kite', { category: 'toys' }));
  go();
  await waitFor(() => expect(workspace.item('category', 'toys')).toBeUndefined());
  const things = await saved(workspace);
  expect(['doll', 'kite'].map((id) => things.get(id)?.category)).toEqual(['house', 'house']);
});

it('changes nothing when somebody else has just deleted the place where everything should go', async () => {
  const { workspace, go } = await askWhereToGo();
  await workspace.backend.remove('category', 'house');
  go();
  await waitFor(() => expect(workspace.item('category', 'house')).toBeUndefined());
  await screen.findByRole('alert');
  expect((await workspace.backend.list('category')).map(({ id }) => id)).toEqual(['toys']);
  expect((await saved(workspace)).get('doll')?.category).toBe('toys');
});

/** Takes something away that stands in a list with names, and saves. */
async function takeAway(name: string, home?: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`), expanded: false }));
  fireEvent.click(await screen.findByRole('button', { name: `Remove “${name}”` }));
  if (home) {
    const question = await dialog(`Remove “${name}”?`);
    fireEvent.change(question.getByRole('combobox'), { target: { value: home } });
    fireEvent.click(question.getByRole('button', { name: 'Remove' }));
  }
}
const save = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Save' })));

it('moves the things of a part that is gone, also those that came into it a moment ago', async () => {
  const things = [picture('cow', { category: 'animals', subcategory: 'farm' }), picture('barn', { category: 'house', subcategory: 'farm' })];
  const workspace = await openWorkspace([category('animals', 0, ['farm', 'sea', 'sky']), category('house', 1, ['farm']), ...things]);
  show(workspace, '/categories/category/animals');
  await takeAway('farm', 'sea');
  await takeAway('sky');
  await workspace.backend.saveMany([picture('hen', { category: 'animals', subcategory: 'farm' }), picture('owl', { category: 'animals', subcategory: 'sky' })]);
  expect((await saved(workspace)).get('cow')?.subcategory).toBe('farm');
  await save();
  await screen.findByText('3 things went along');
  const now = await saved(workspace);
  expect(['cow', 'hen', 'owl', 'barn'].map((id) => now.get(id)?.subcategory)).toEqual(['sea', 'sea', null, 'farm']);
});

it('gives things another answer when theirs is gone, also those that got it a moment ago', async () => {
  const fact = zAttribute.parse({ id: 'home', name: words('home'), question: words('home'), values: ['farm', 'sea', 'sky'].map((id) => ({ id, name: words(id) })) });
  const workspace = await openWorkspace([category('toys', 0), published('attribute', fact), picture('cow', { attributes: { home: 'farm', legs: 'four' } })]);
  show(workspace, '/categories/fact/home');
  await takeAway('farm', 'sea');
  await takeAway('sky');
  await workspace.backend.saveMany([picture('hen', { attributes: { home: 'farm' } }), picture('owl', { attributes: { home: 'sky', legs: 'two' } })]);
  await save();
  await screen.findByText('3 things went along');
  const now = await saved(workspace);
  expect(['cow', 'hen', 'owl'].map((id) => now.get(id)?.attributes)).toEqual([{ home: 'sea', legs: 'four' }, { home: 'sea' }, { legs: 'two' }]);
});
