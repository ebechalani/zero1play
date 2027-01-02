# Drawing guide

How to make artwork for Zero1 Play. Read `docs/ART_DIRECTION.md` first: it says how
things must look. This page says how to produce them.

Pictures are written as small TypeScript functions with the drawing kit
(`packages/art/src/kit.ts`). The kit applies the house style by itself: light from
the upper left, coloured shade, soft highlights. That is why drawings made by
different people look like one family.

## Where things go

| What | Where | Made with |
| --- | --- | --- |
| Library objects | `packages/content/art/objects/<group>.ts` | `object(id, a => …)` |
| Library backgrounds | `packages/content/art/backgrounds/<group>.ts` | `background(id, a => …)` |
| Artwork of the app itself (islands, rewards, avatars) | `packages/art/src/<folder>/` | `draw(name, a => …)` |

A drawing keeps its shape in Safari and Firefox, and only Chrome stretches it to the place where it stands. When a
drawing has to fill a place of another shape, such as a door or a row of hills, write `stretched(draw(…))`.

Each file in `packages/content/art/**` has a default export: an array of drawings.

```ts
import { object } from '../define.ts';
import { blob, INK, RAMPS } from '../../../art/src/kit.ts';

export default [
  object('apple', (a) => {
    a.tube('M262 150C258 118 268 88 292 66', 20, 'bark');
    a.solid('M276 104C300 58 364 52 398 82C376 128 318 136 276 104Z', 'leaf', {
      inside: (b) => b.line('M286 102C318 92 352 86 386 84', RAMPS.leaf.deep, 5, 0.6),
    });
    a.solid('M256 158C300 116 392 120 424 190C462 276 408 420 332 446C300 456 280 440 256 440C232 440 212 456 180 446C104 420 50 276 88 190C120 120 212 116 256 158Z', 'red', {
      shade: 0.085,
      inside: (b) => b.dot(256, 150, 66, 26, RAMPS.red.deep, 0.55),
    });
    a.shine(150, 226, 24, 44, 24, 0.75);
    a.shine(136, 292, 9, 15, 18, 0.55);
  }),

  object('cat', (a) => {
    a.tube('M372 416C452 420 470 340 428 306', 38, 'orange');
    a.solid(blob([[256, 250], [352, 300], [376, 410], [330, 462], [256, 470], [182, 462], [136, 410], [160, 300]], 0.9), 'orange', {
      inside: (b) => b.dot(256, 432, 66, 88, '#FFF3DC', 0.95),
    });
    a.pill(176, 420, 66, 52, 'cream', { gloss: false });
    a.pill(270, 420, 66, 52, 'cream', { gloss: false });
    a.solid('M118 190C104 116 116 58 138 50C164 44 214 92 232 128Z', 'orange', { inside: (b) => b.flat('M138 164C132 118 138 88 148 84C162 82 188 108 200 126Z', '#FF8FBC', 0.9) });
    a.solid('M394 190C408 116 396 58 374 50C348 44 298 92 280 128Z', 'orange', { inside: (b) => b.flat('M374 164C380 118 374 88 364 84C350 82 324 108 312 126Z', '#FF8FBC', 0.9) });
    a.ball(256, 208, 158, 134, 'orange', {
      gloss: false,
      inside: (b) => {
        b.dot(256, 286, 84, 62, '#FFF3DC');
        for (const [x, tilt] of [[222, -8], [256, 0], [290, 8]] as const) b.dot(x, 92, 11, 34, RAMPS.orange.deep, 0.75, tilt);
      },
    });
    a.shine(158, 140, 34, 16, -38, 0.6);
    a.eyes(256, 214, 146, 19);
    a.cheeks(256, 256, 226, 24);
    a.flat('M240 244Q256 236 272 244Q270 258 256 262Q242 258 240 244Z', '#E0455A');
    a.line('M256 262C254 280 236 282 228 272M256 262C258 280 276 282 284 272', INK, 6);
  }),
];
```

## The kit in one minute

- `solid(path, paint, { shade, inside })` any closed shape with volume. `inside`
  draws markings that are clipped to the shape.
- `ball`, `pill`, `ring` the Zero, the One and the hollow Zero.
- `tube(path, width, paint)` round strokes: stems, tails, handles, cables.
- `flat`, `line`, `dot` markings and small details without volume.
- `eyes`, `cheeks`, `smile` the family face. Use them for every character.
- `shine` the highlight. `shadow` soft contact shadow, for scenes only.
- `group(transform, …)`, `clip(path, …)` composition.
- Path makers: `ellipse`, `roundRect`, `blob` (smooth curve through points),
  `polygon` (rounded corners), `star`.
- Paints: a name from `RAMPS` or `rampOf('#hex')`. Colours: `mix(a, b, 0.5)`.
- `scenery.ts` has trees, clouds, hills, water, rocks, flowers and more, each
  standing on its foot point, with `haze` for distance.

Order matters: draw what is behind first.

## See what you made

Always look at the picture. The code never tells you whether a duck looks like a duck.

```
node packages/content/scripts/build-art.ts fruits
node tools/sheet.mjs "packages/content/build/art/objects/{apple,pear}.svg" --out .artifacts/fruits.png --cell 300 --silhouette
node tools/measure-art.mjs "packages/content/build/art/objects/{apple,pear}.svg"
```

`build-art` also checks the technical rules. `measure-art` reports objects that are
too small, off centre or cut off. Open the PNG, compare it with the quality bar in
the art direction, fix, repeat.
