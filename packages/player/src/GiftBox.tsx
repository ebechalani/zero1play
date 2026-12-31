import { draw, Drawing, ellipse, mix, RAMPS, roundRect } from '@zero1/art';

/** The box: a wide One with a ribbon around it. */
const BOX = draw('player-gift-box', (a) => {
  a.solid(roundRect(84, 232, 344, 236, 44), 'purple', {
    inside: (b) => {
      b.flat(roundRect(212, 200, 88, 300, 0), RAMPS.yellow.base);
      b.flat(roundRect(272, 200, 28, 300, 0), RAMPS.yellow.deep, 0.55);
      for (const [x, y] of [[140, 312], [168, 402], [350, 330], [386, 416]] as const) b.raw(`<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${RAMPS.purple.light}" stroke-width="9" opacity="0.75"/>`);
      for (const [x, y] of [[176, 336], [126, 372], [398, 352], [340, 398]] as const) b.flat(roundRect(x - 5, y - 15, 10, 30, 5), RAMPS.purple.light, 0.75);
      b.flat(roundRect(60, 214, 400, 44, 0), RAMPS.purple.shade, 0.35);
    },
  });
});

/** The lid with its bow. It flies off when the present opens. */
const LID = draw('player-gift-lid', (a) => {
  a.solid('M256 158C214 78 132 66 112 110C96 148 156 184 250 178Z', 'yellow', { inside: (b) => b.flat(ellipse(170, 132, 34, 17), mix(RAMPS.yellow.deep, RAMPS.yellow.shade, 0.35), 0.75) });
  a.solid('M256 158C298 78 380 66 400 110C416 148 356 184 262 178Z', 'yellow', { inside: (b) => b.flat(ellipse(342, 132, 34, 17), mix(RAMPS.yellow.deep, RAMPS.yellow.shade, 0.35), 0.75) });
  a.solid(roundRect(60, 172, 392, 76, 34), 'purple', {
    inside: (b) => {
      b.flat(roundRect(212, 160, 88, 100, 0), RAMPS.yellow.base);
      b.flat(roundRect(272, 160, 28, 100, 0), RAMPS.yellow.deep, 0.55);
    },
  });
  a.ball(256, 164, 34, 30, 'yellow');
  a.shine(112, 192, 26, 9, -4, 0.7);
});

/** A present. It hops in while it is closed, and then its lid flies off. */
export function GiftBox({ open, className }: { open: boolean; className?: string }) {
  return (
    <span className={className ? `zp-gift ${className}` : 'zp-gift'} data-open={open || undefined} aria-hidden>
      <Drawing svg={BOX} />
      <Drawing svg={LID} className="zp-gift-lid" />
    </span>
  );
}
