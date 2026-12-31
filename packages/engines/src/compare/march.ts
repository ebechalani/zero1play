// Two by two through the door. The one that is left over comes last.

/** Milliseconds: standing in line, from pair to pair, and the way to the door. */
const LINE_UP = 420;
const NEXT = 190;
const WALK = 460;

const turnOf = (i: number) => Math.floor(i / 2);
export const marchTime = (count: number) => LINE_UP + turnOf(count - 1) * NEXT + WALK;

/** When a pair is nearly at the door. That is the moment for its small sound. */
export const noteTime = (pair: number) => LINE_UP + pair * NEXT + WALK * 0.7;
export const pairsOf = (count: number) => turnOf(count - 1) + 1;

/** Lets everything that stands in front of the doors walk to the middle of one of them. Whoever starts them can also make them wait. */
export function march(stage: Element, door: Element, speed: number): Animation[] {
  const goal = door.getBoundingClientRect();
  const things = [...stage.querySelectorAll('.cmp-mat .cmp-thing, [data-march]')];
  const isRolling = things[0]?.hasAttribute('data-march');
  const mat = stage.querySelector('.cmp-mat .cmp-inside')?.getBoundingClientRect();
  return things.map((thing, i) => {
    const style = (thing as HTMLElement).style;
    const box = thing.getBoundingClientRect();
    // Things are on their way to their partner. Where they will stand is written in their style.
    const [x, y] = isRolling || !mat ? [box.x, box.y] : [mat.x + parseFloat(style.getPropertyValue('--x')), mat.y + parseFloat(style.getPropertyValue('--y'))];
    const size = isRolling ? box.width : parseFloat(style.width);
    const dx = goal.x + goal.width / 2 - x - size / 2;
    const dy = goal.y + goal.height * 0.72 - y - size / 2;
    const inner = isRolling ? thing : thing.firstElementChild!;
    const turn = isRolling ? ` rotate(${dx < 0 ? -360 : 360}deg)` : '';
    const small = Math.min(1, (goal.width * 0.32) / size);
    return inner.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - size * 0.22}px) scale(${(1 + small) / 2})${turn.replace('360', '180')}`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${small})${turn}`, opacity: 1, offset: 0.88 },
        { transform: `translate(${dx}px, ${dy}px) scale(${small * 0.7})${turn}`, opacity: 0 },
      ],
      { duration: WALK / speed, delay: (LINE_UP + turnOf(i) * NEXT) / speed, easing: 'ease-in-out', fill: 'forwards' },
    );
  });
}
