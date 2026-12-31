// The pictures have to say the same as the words. A child who looks closely must always be right.
import { describe, expect, it } from 'vitest';
import { neighbour } from '@zero1/engine-sdk/drag/geometry.ts';
import { layoutOf, solidOf, spotAt, type Rect } from './layout.ts';
import { miniOf } from './Mini.tsx';
import { isTrueAt, MARK_IDS, PAIRS, PEOPLE, placeOf, placesOf, type World } from './places.ts';

const FLANKS = ['table', 'chair', 'cupboard', 'box', 'basket'] as const;
const both = <T>(make: (flip: boolean) => T) => [make(false), make(true)];
const WORLDS: World[] = both((flip) => [
  ...MARK_IDS.map((id): World => ({ marks: [id], person: null, flip, tint: 0 })),
  ...PAIRS.map(([a, b]): World => ({ marks: [a, b], person: null, flip, tint: 0 })),
  ...PEOPLE.flatMap((id) => (['front', 'back'] as const).flatMap((seen): World[] => [
    { marks: [], person: { id, seen }, flip, tint: 0 },
    ...FLANKS.map((mark): World => ({ marks: [mark, mark], person: { id, seen }, flip, tint: 0 })),
  ])),
]).flat();
const name = (world: World) => `${world.marks.join('+')} ${world.person ? `${world.person.id} ${world.person.seen}` : ''}${world.flip ? ' mirrored' : ''}`;

const middle = ({ x, width }: Rect) => x + width / 2;
const feet = ({ y, height }: Rect) => y + height;
const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
const area = ({ width, height }: Rect) => width * height;

describe('where: the pictures agree with the words', () => {
  it.each(WORLDS.map((world) => [name(world), world] as const))('%s', (_, world) => {
    const layout = layoutOf(world);
    const places = placesOf(world);
    expect(layout.spots.map(({ place }) => place).sort()).toEqual([...places].sort());
    for (const place of places) {
      const { at, mark, side } = placeOf(place);
      const { box, layer, hit } = spotAt(layout, place);
      const owner = at === 'between' ? layout.marks[0] : mark === undefined ? layout.person! : layout.marks[mark];
      const solid = solidOf(owner);
      const covered = overlap(box, solid) / area(box);
      // Everything can be seen and touched.
      const { view } = layout;
      expect(box.x >= view.x && box.y >= view.y && box.x + box.width <= view.x + view.width && feet(box) <= feet(view)).toBe(true);
      expect(overlap(box, hit)).toBeGreaterThan(area(box) * 0.4);
      if (at === 'behind') {
        expect(layer).toBeLessThan(2);
        // Half hidden: enough to be behind, and enough to be recognised.
        expect(covered).toBeGreaterThan(0.12);
        expect(covered).toBeLessThan(0.62);
      }
      if (at === 'front') {
        expect(layer).toBe(5);
        expect(feet(box)).toBeGreaterThan(30);
        for (const other of places.filter((id) => placeOf(id).at !== 'front')) expect(feet(box)).toBeGreaterThan(feet(spotAt(layout, other).box) + 20);
      }
      if (at === 'on') expect(feet(box)).toBeLessThan(-50);
      if (at === 'under' && world.marks[mark!] !== 'tree') {
        expect(box.y).toBeGreaterThan(solid.y + solid.height - 14);
        expect(feet(box)).toBeLessThan(6);
      }
      if (at === 'in') expect(layer).toBe(3);
      if (at === 'beside') expect(covered).toBe(0);
      if (at === 'between') {
        const [left, right] = layout.marks.map(solidOf);
        expect(middle(box)).toBeGreaterThan(left.x + left.width);
        expect(middle(box)).toBeLessThan(right.x);
      }
      // Somebody who looks at us has the left hand on our right.
      const own = side ?? (at === 'left' || at === 'right' ? at : undefined);
      if (own) expect(middle(box) < middle(solidOf(layout.person!))).toBe((own === 'left') === (world.person!.seen === 'back'));
    }
  });

  it('never leaves doubt about where something was put', () => {
    for (const world of WORLDS) {
      const { spots } = layoutOf(world);
      for (const a of spots) for (const b of spots) if (a.place < b.place) expect(overlap(a.hit, b.hit) / Math.min(area(a.hit), area(b.hit)), `${name(world)}: ${a.place} and ${b.place}`).toBeLessThan(0.45);
    }
  });

  it('lets the arrow keys walk to every place', () => {
    for (const world of WORLDS) {
      const all = layoutOf(world).spots.map(({ place, hit }) => ({ id: place, box: hit }));
      const reached = new Set([all[0].id]);
      // A set grows while one walks through it.
      for (const id of reached) {
        const from = all.find((spot) => spot.id === id)!.box;
        for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const) {
          const next = neighbour(from, all.filter((spot) => spot.id !== id), key);
          if (next) reached.add(next);
        }
      }
      expect(reached.size, name(world)).toBe(all.length);
    }
  });

  it('shows the same words on the small pictures', () => {
    for (const world of WORLDS) {
      for (const place of placesOf(world)) {
        const small = miniOf(world, place);
        const [a, b] = [placeOf(place), placeOf(small.place)];
        expect(placesOf(small.world)).toContain(small.place);
        expect([b.at, b.side]).toEqual([a.at, a.side]);
        if (a.mark !== undefined) expect(small.world.marks[b.mark!]).toBe(world.marks[a.mark]);
        // Left is left on every small picture that is about it, so that one can compare.
        if (b.side || b.at === 'left' || b.at === 'right') expect(small.world.person!.seen).toBe('back');
      }
    }
  });

  it('knows that whoever stands at a tree is under it as well', () => {
    const tree: World = { marks: ['tree'], person: null, flip: false, tint: 0 };
    expect(isTrueAt(tree, '0:under', '0:behind')).toBe(true);
    expect(isTrueAt(tree, '0:behind', '0:under')).toBe(false);
  });
});
