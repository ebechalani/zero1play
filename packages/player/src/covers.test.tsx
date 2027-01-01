// @vitest-environment happy-dom
// The covers of all games that Zero1 ships, drawn from the words and picture names of the real library.
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { zCatalog, type Activity, type FileRef, type Lang, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { starterItems } from '@zero1/content/seed.ts';
import { LibraryProvider, Picture } from '@zero1/engine-sdk';
import { createDemoLibrary, demoFile } from '@zero1/engine-sdk/harness.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider } from '@zero1/i18n';
import { ActivityCover } from './ActivityCover.tsx';
import { PlayLanguage } from './play-language.ts';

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

it('asks with the Arabic sign in Arabic', () => {
  const { container } = render(
    <LocaleProvider lang="ar">
      <LibraryProvider library={library}>
        {activities.map((activity) => (
          <div key={activity.id} id={activity.id}>
            <ActivityCover activity={activity} plain />
          </div>
        ))}
      </LibraryProvider>
    </LocaleProvider>,
  );
  expect([...container.children].filter(({ textContent }) => textContent.includes('?')).map(({ id }) => id)).toEqual([]);
  expect(container.textContent).toContain('؟');
});

it('shows Arabic letters, and no others, where the letters of a game are Arabic', () => {
  const games = activities.filter(({ engine, config, languages }) => languages.includes('ar') && (['letters', 'order', 'trace'].includes(engine.id) || (['typing', 'dots', 'flight'].includes(engine.id) && config.mode !== 'dice')));
  const { container } = render(
    <LocaleProvider lang="ar">
      <LibraryProvider library={library}>
        {games.map((activity) => (
          <div key={activity.id} id={activity.id}>
            <ActivityCover activity={activity} plain />
          </div>
        ))}
      </LibraryProvider>
    </LocaleProvider>,
  );
  expect([...container.children].filter(({ textContent }) => /[a-z]/i.test(textContent)).map(({ id }) => id)).toEqual([]);
  const withLetters = games.filter(({ engine, config }) => ['letters', 'typing'].includes(engine.id) || config.mode === 'letters');
  // Tracing draws its letter.
  expect(withLetters.filter(({ id, engine }) => engine.id !== 'trace' && !/[\u0621-\u064A]/.test(container.querySelector(`[id="${id}"]`)!.textContent)).map(({ id }) => id)).toEqual([]);
});

/**
 * What the round window of an island shows of a drawing of 120 × 80, to each side of its middle: the opening of the
 * ring in `World.tsx` over the box of `.world-cover` in `world.css`. The play button lies over the lower right.
 */
const OPENING = { x: 30.4, y: 36.3 };
const BUTTON = { x: 30, y: 31.6, r: 15 };

const valueOf = (element: Element | null, name: string, usual: number) => Number((element as HTMLElement | null)?.style.getPropertyValue(name) || usual);
/** SVG turns around a point and without a unit, the matrix of the browser does not. */
const inCss = (transform: string) => transform.replace(/rotate\(([-.\d]+)[ ,]*([-.\d]+)?[ ,]*([-.\d]+)?\)/g, (_, turn, x = 0, y = 0) => `translate(${x} ${y}) rotate(${turn}deg) translate(${-x} ${-y})`);

/** The middle and the size of a picture in front of a drawing, or of the writing in it, in units of the drawing. */
function placeOf(thing: Element) {
  if (thing.matches('.z1-cover-at')) return { x: valueOf(thing, '--x', 0), y: valueOf(thing, '--y', 0), width: valueOf(thing, '--width', 0), height: valueOf(thing, '--height', 0) };
  let transform = '';
  for (let element: Element | null = thing; element && !element.matches('.z1-cover-drawing'); element = element.parentElement) transform = `${element.getAttribute('transform') ?? ''} ${transform}`;
  const matrix = new DOMMatrix(inCss(transform));
  const [size, left, bottom] = ['font-size', 'x', 'y'].map((name) => Number(thing.getAttribute(name) ?? 0));
  const { x, y } = matrix.transformPoint(new DOMPoint(left, bottom - size * 0.35));
  const scale = Math.hypot(matrix.a, matrix.b);
  return { x, y, width: size * 0.55 * thing.textContent.length * scale, height: size * 0.7 * scale };
}

/** Seen whole through the opening, and not behind the play button. */
function isSeen(thing: Element) {
  const look = thing.closest('.z1-cover-look');
  const { x, y, width, height } = placeOf(thing);
  const zoom = valueOf(look, '--zoom', 1);
  const [dx, dy] = [(x - valueOf(look, '--x', 60)) * zoom, (y - valueOf(look, '--y', 40)) * zoom];
  const [farX, farY] = [Math.abs(dx) + width * 0.35 * zoom, Math.abs(dy) + height * 0.35 * zoom];
  return (farX / OPENING.x) ** 2 + (farY / OPENING.y) ** 2 <= 1 && Math.hypot(dx - BUTTON.x, dy - BUTTON.y) > BUTTON.r;
}

it('shows in the round window of an island at least half of the pictures and numbers of a drawing', () => {
  const games = activities.filter(({ worldId, status }) => worldId && status === 'published');
  const { container } = render(
    <LibraryProvider library={library}>
      {games.map((activity) => (
        <div key={activity.id} id={activity.id}>
          <ActivityCover activity={activity} plain />
        </div>
      ))}
    </LibraryProvider>,
  );
  const things = new Map([...container.children].map((cover) => [cover.id, [...cover.querySelectorAll('.z1-cover-at, .z1-cover-drawing text')]]));
  expect([...things.values()].filter(({ length }) => length > 0).length).toBeGreaterThan(40);
  expect([...things].filter(([, all]) => all.filter(isSeen).length < all.length / 2).map(([id]) => id)).toEqual([]);
});

it('shows the letters of the language in which children play, not those of the page', () => {
  const activity = activities.find(({ id }) => id === 'word-builder')!;
  const textOf = (page: Lang, play: Lang | null, languages = activity.languages) => {
    const { container, unmount } = render(
      <LocaleProvider lang={page}>
        <LibraryProvider library={library}>
          <PlayLanguage value={play}>
            <ActivityCover activity={{ ...activity, languages }} />
          </PlayLanguage>
        </LibraryProvider>
      </LocaleProvider>,
    );
    const isArabic = /[\u0621-\u064A]/.test(container.textContent);
    const { dir } = container.querySelector<HTMLElement>('.z1-cover-things')!;
    unmount();
    return [isArabic ? 'ar' : 'latin', dir];
  };
  expect(textOf('en', 'ar')).toEqual(['ar', 'rtl']);
  expect(textOf('ar', 'fr')).toEqual(['latin', 'ltr']);
  expect(textOf('ar', null)).toEqual(['ar', 'rtl']);
  // This one is only there in French.
  expect(textOf('ar', 'ar', ['fr'])).toEqual(['latin', 'ltr']);
});
