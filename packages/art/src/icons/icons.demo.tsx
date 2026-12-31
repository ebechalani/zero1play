import type { CSSProperties } from 'react';
import { games } from './games.ts';
import { Icon, ICON_NAMES, type IconName } from './Icon.tsx';

/** Every icon with its name. */
export function All() {
  return (
    <main className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-y-5 p-5">
      {ICON_NAMES.map((name) => (
        <figure key={name} className="flex flex-col items-center gap-1.5">
          <Icon name={name} size={48} />
          <figcaption className="text-center text-xs font-bold text-ink-3">{name}</figcaption>
        </figure>
      ))}
    </main>
  );
}

/** The signs of the games on white and on blue, big, as on a card and as in a list. */
export function Games() {
  const row = (name: IconName) => [96, 48, 24].map((size) => <Icon key={size} name={name} size={size} />);
  return (
    <main className="grid grid-cols-[repeat(auto-fill,minmax(212px,1fr))] gap-3 bg-white p-4">
      {(Object.keys(games) as IconName[]).map((name) => (
        <figure key={name}>
          <div className="flex items-center justify-center gap-3 pb-2 text-ink">{row(name)}</div>
          <div className="flex items-center justify-center gap-3 rounded-2xl bg-blue py-2 text-white">{row(name)}</div>
          <figcaption className="pt-1 text-center text-sm font-bold text-ink-3">{name}</figcaption>
        </figure>
      ))}
    </main>
  );
}

const SELECTION: IconName[] = ['home', 'worlds', 'create', 'trophy', 'hint', 'search', 'settings', 'print', 'sound', 'eye', 'microphone', 'robot', 'curriculum', 'worksheet'];

/** From the smallest toolbar to a whiteboard. */
export function Sizes() {
  return (
    <main className="space-y-6 p-8">
      {[20, 24, 32, 64, 96].map((size) => (
        <section key={size} className="flex items-center gap-4">
          <span className="w-8 text-sm font-bold text-ink-3">{size}</span>
          {SELECTION.map((name) => (
            <Icon key={name} name={name} size={size} />
          ))}
        </section>
      ))}
      <p className="flex items-center gap-2 font-display text-2xl">
        <Icon name="star" className="text-yellow" /> Icons follow the size and the colour of the text. <Icon name="forward" />
      </p>
    </main>
  );
}

const BRAND = ['blue', 'turquoise', 'yellow', 'coral', 'purple', 'leaf', 'orange', 'pink'];
const ON_COLOR: IconName[] = ['home', 'play', 'worlds', 'create', 'trophy', 'packs', 'hint', 'settings', 'sound', 'gift', 'zero', 'one'];
const TWO_COLORS: [icon: string, second: string][] = [
  ['ink', 'yellow'],
  ['blue', 'turquoise-light'],
  ['purple', 'pink'],
  ['coral-deep', 'yellow'],
  ['leaf-deep', 'leaf-light'],
];

/** White on the brand colours, and two real colours through `--icon-2`. */
export function OnColor() {
  return (
    <main className="space-y-3 p-8">
      {BRAND.map((color) => (
        <section key={color} className="flex w-fit gap-6 rounded-full px-8 py-3 text-white" style={{ background: `var(--color-${color})` }}>
          {ON_COLOR.map((name) => (
            <Icon key={name} name={name} size={48} />
          ))}
        </section>
      ))}
      {TWO_COLORS.map(([color, second]) => (
        <section key={color} className="flex gap-6 px-8 py-2" style={{ color: `var(--color-${color})`, '--icon-2': `var(--color-${second})` } as CSSProperties}>
          {ON_COLOR.map((name) => (
            <Icon key={name} name={name} size={48} />
          ))}
        </section>
      ))}
    </main>
  );
}
