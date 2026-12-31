// @vitest-environment happy-dom
// The covers of all games that Zero1 ships, drawn from the words and picture names of the real library.
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { zCatalog, type Activity, type FileRef, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { starterItems } from '@zero1/content/seed.ts';
import { LibraryProvider, Picture } from '@zero1/engine-sdk';
import { createDemoLibrary, demoFile } from '@zero1/engine-sdk/harness.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { ActivityCover } from './ActivityCover.tsx';

afterEach(cleanup);

/** Any picture that the build could have made. */
class ArtFiles extends Map<string, FileRef> {
  override get(name: string) {
    return demoFile(`/art/${name}.svg`);
  }
}
const items = starterItems({ files: new ArtFiles(), engines: ENGINES, now: '2026-01-01T00:00:00.000Z' });
const of = <T,>(kind: string) => items.filter((item) => item.kind === kind).map((item) => item.data as T);
const activities = of<Activity>('activity');
const library = createDemoLibrary(of<Resource>('resource'), { catalog: zCatalog.parse(CATALOG), activities });

it('has a drawing of Zero and One wherever somebody asks for a picture, also as a shadow', () => {
  for (const id of ['zero', 'one']) {
    const { container, unmount } = render(
      <LibraryProvider library={library}>
        <Picture resource={library.resource(id)} />
        <Picture resource={library.resource(id)} expression="surprised" />
        <Picture resource={library.resource(id)} silhouette />
      </LibraryProvider>,
    );
    expect(container.querySelectorAll('.z1-picture img')).toHaveLength(3);
    expect(container.querySelector('.z1-picture-lost')).toBeNull();
    const [usual, surprised] = [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'));
    expect(surprised).not.toBe(usual);
    unmount();
  }
});

it('shows on the cover of every game what it is about, and never a lost picture', () => {
  const { container } = render(
    <LibraryProvider library={library}>
      {activities.map((activity) => (
        <div key={activity.id} id={activity.id}>
          <ActivityCover activity={activity} />
        </div>
      ))}
    </LibraryProvider>,
  );
  const covers = [...container.children];
  expect(covers.length).toBeGreaterThan(140);
  expect(covers.filter((cover) => cover.querySelector('.z1-picture-lost')).map(({ id }) => id)).toEqual([]);
  // A picture, a drawing, or at least a number or a word.
  const isEmpty = (cover: Element) => !cover.querySelector('.z1-cover-things :is(img, svg > *)') && !cover.querySelector('.z1-cover-things')?.textContent?.trim();
  expect(covers.filter(isEmpty).map(({ id }) => id)).toEqual([]);
});
