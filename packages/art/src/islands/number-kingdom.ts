import { flower, grass, mushroom, roundTree } from '../scenery.ts';
import { type Art, type Ramp } from '../kit.ts';
import { islandBase, shoreRock } from './base.ts';
import { archWindow, flagPole, glyph, openGate, pennant, shrub, zeroWindow, type GlyphName, type IslandDrawing } from './details.ts';
import { battlements, cone, drum, extrude, floor, frame, lit, ribbon, type Pt } from './diorama.ts';

const MEADOW: Ramp = { light: '#F6ECFF', base: '#DCC6FF', deep: '#B492F4', shade: '#7D53DC' };
const ROCK: Ramp = { light: '#B9A4F7', base: '#8567DE', deep: '#5D3FBE', shade: '#3E268C' };
const WALL: Ramp = { light: '#BCA3FF', base: '#8B5CF6', deep: '#6938D9', shade: '#47249E' };
const TREE: Ramp = { light: '#FFD6E8', base: '#FF9CC5', deep: '#E9689F', shade: '#A93A7C' };

/** A straight wall with teeth, standing on (0, 0). */
function toothed(w: number, h: number, teeth: number, tooth = 15): string {
  const step = w / (teeth * 2 - 1);
  let d = `M0 0V${-h}`;
  for (let i = 0; i < teeth; i++) d += `V${-h - tooth}H${(i * 2 + 1) * step}${i < teeth - 1 ? `V${-h}H${(i * 2 + 2) * step}` : ''}`;
  return `${d}V0Z`;
}

function wall(a: Art, x: number, y: number, w: number, h: number, teeth: number, angle: number) {
  const fr = frame(x, y, angle);
  a.group(fr.transform, () => extrude(a, toothed(w, h, teeth), fr.back(26), WALL, { shade: 0.03 }));
}

function digitTower(a: Art, name: GlyphName, x: number, y: number, h: number, decorate: (a: Art) => void) {
  const fr = frame(x, y, 13);
  a.group(fr.transform, () => {
    extrude(a, glyph(name, 0, 0, h, 0.27), fr.back(66), 'yellow', { bevel: 5, shade: 0.045 });
    decorate(a);
  });
}

export const numberKingdom: IslandDrawing = {
  draw(a) {
    const path: Pt[] = [[322, 420], [330, 440], [312, 462], [330, 498]];
    islandBase(a, {
      top: MEADOW,
      side: ROCK,
      seed: 2.2,
      shadowColor: '#47249E',
      shadows: [[92, 410, 42], [322, 414, 104, 0.3], [188, 424, 74, 0.3], [476, 432, 76, 0.3]],
      onTop: () => floor(a, ribbon(path, [70, 74, 86, 112]), { light: '#FFF3C9', base: '#FFE2A0', deep: '#F9C667', shade: '#F08C1A' }),
    });

    /* Slim towers behind, so the castle has a storybook skyline. */
    for (const [x, y, r, h, roof] of [[250, 372, 27, 176, 96], [408, 370, 27, 168, 92]] as const) {
      drum(a, x, y, r, h, WALL, { lid: null });
      archWindow(a, x - 2, y - h * 0.68, 15, 26, { rim: 3.5 });
      flagPole(a, x, y - h - roof + 8, 44);
      cone(a, x, y - h + 6, r * 1.42, roof, 'pink');
    }
    wall(a, 150, 384, 150, 62, 6, 9);
    wall(a, 350, 392, 140, 62, 6, 9);

    /* The gatehouse carries the 2. */
    drum(a, 322, 412, 84, 92, WALL, { lid: lit(WALL, 0.6) });
    openGate(a, 322, 441, 50, 60, 'yellow');
    battlements(a, 322, 321, 77, 16, 21, 15, WALL, 'back');
    digitTower(a, '2', 264, 320, 178, () => zeroWindow(a, 104, -120, 9));
    battlements(a, 322, 321, 77, 16, 21, 15, WALL, 'front');
    flagPole(a, 340, 138, 46);

    digitTower(a, '1', 126, 420, 184, () => {
      archWindow(a, 75, -92, 17, 28, { rim: 3.5 });
      archWindow(a, 75, -44, 17, 28, { rim: 3.5 });
    });
    digitTower(a, '3', 414, 424, 184, () => {
      zeroWindow(a, 104, -124, 9);
      zeroWindow(a, 110, -52, 9);
    });

    /* One tree, two bushes, three mushrooms. */
    roundTree(a, 92, 410, 0.62, { paint: TREE, ground: false });
    shrub(a, 226, 460, 0.42, TREE);
    shrub(a, 262, 474, 0.52, TREE);
    mushroom(a, 404, 474, 0.42, { paint: 'pink' });
    mushroom(a, 440, 468, 0.5, { paint: 'pink' });
    mushroom(a, 474, 458, 0.38, { paint: 'pink' });
    flower(a, 150, 456, 0.5, { paint: 'snow' });
    flower(a, 172, 464, 0.42, { paint: 'yellow', center: 'orange' });
    flower(a, 526, 452, 0.4, { paint: 'snow' });
    grass(a, 118, 440, 0.4, { paint: MEADOW });
    grass(a, 554, 430, 0.4, { paint: MEADOW });
    shoreRock(a, 96, 520, 0.82, ROCK);
    shoreRock(a, 124, 534, 0.5, ROCK);
    shoreRock(a, 540, 516, 0.95, ROCK);
  },
  parts: [
    { box: [246, 60, 60, 36], motion: 'sway', pivot: [250, 78], draw: (a) => pennant(a, 251, 66, 46, 24, 'pink') },
    { box: [336, 82, 72, 40], motion: 'sway', pivot: [340, 102], draw: (a) => pennant(a, 341, 88, 58, 28, 'pink') },
    { box: [404, 70, 60, 36], motion: 'sway', pivot: [408, 88], draw: (a) => pennant(a, 409, 76, 46, 24, 'pink') },
  ],
};
