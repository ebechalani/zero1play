// The people in their tree, with the ribbons between them.
import { useMemo, type CSSProperties } from 'react';
import { stripTashkeel } from '@zero1/core';
import { Icon, type IconName } from '@zero1/art';
import { FitText, UNKNOWN, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { Crown } from './Crown.tsx';
import { Face } from './Face.tsx';
import type { Person } from './families.ts';
import type { Mood } from './faces.ts';
import { between } from './kin.ts';
import { beadsOf, growTree, ribbonBetween, ribbonsOf, type Seats } from './layout.ts';
import { ME } from './plan.ts';
import type { Room } from './room.ts';
import './tree.css';

/**
 * `asked`: who is that? `asking`: whose family word it is, when it is not the child's own. `way`: on the way to
 * somebody. `glow`: one of the last two after a hint. `far`: out of the question now.
 */
export type Look = 'idle' | 'asked' | 'asking' | 'way' | 'right' | 'retry' | 'glow' | 'far';

const SIGNS: Partial<Record<Look, IconName>> = { right: 'check', retry: 'restart', glow: 'hint' };

export interface TreeProps {
  people: readonly Person[];
  seats: Seats;
  room: Room;
  label: string;
  /** Lit ribbons: everybody on the way, beginning with the one who asks. */
  way: readonly string[];
  lookOf(id: string): Look;
  moodOf(id: string): Mood;
  /** The name, or a family word for a while. */
  captionOf(id: string): { text: string; isWord: boolean };
  aboutOf(id: string): string;
  /** Who comes into the tree now, or null for everybody. */
  fresh: readonly string[] | null;
  isParty: boolean;
  onPress(id: string, button: HTMLElement): void;
}

export function Tree({ people, seats, room, label, way, lookOf, moodOf, captionOf, aboutOf, fresh, isParty, onPress }: TreeProps) {
  const { crown, leaves, trunk } = room;
  const tree = useMemo(() => growTree(seats, { width: crown.width - leaves * 1.4, height: crown.height - leaves * 1.7 }), [seats, crown.width, crown.height, leaves]);
  const [ribbons, beads] = useMemo(() => [ribbonsOf(tree), beadsOf(tree)], [tree]);
  const lit = way.slice(1).map((id, i) => ribbonBetween(tree, way[i]!, id, between(people, way[i]!, id)));
  const thick = Math.max(6, tree.face * 0.105);
  const shift = { x: leaves * 0.7, y: leaves * 0.8 };
  const isFresh = (id: string) => fresh === null || fresh.includes(id);
  return (
    <div role="group" aria-label={label} dir="ltr" className="fam-tree" style={{ width: crown.width, height: crown.height + trunk, '--face': `${tree.face}px`, '--label': `${tree.label}px` } as CSSProperties}>
      <Crown {...crown} trunk={trunk} leaves={leaves} />
      <div className="fam-people" style={{ left: shift.x, top: shift.y }}>
        <svg className="fam-ribbons" data-fresh={fresh === null || fresh.length > 0 || undefined} width="1" height="1" aria-hidden="true">
          <g className="fam-ribbon-shade" strokeWidth={thick} transform={`translate(0 ${thick * 0.3})`}>{ribbons.map((d, i) => <path key={i} d={d} />)}</g>
          <g className="fam-ribbon" strokeWidth={thick}>{ribbons.map((d, i) => <path key={i} d={d} />)}</g>
          <g className="fam-ribbon-light" strokeWidth={thick * 0.26} transform={`translate(0 ${thick * -0.2})`}>{ribbons.map((d, i) => <path key={i} d={d} />)}</g>
          {lit.map((d, i) => (
            <g key={d + i} className="fam-lit">
              <path d={d} strokeWidth={thick * 1.9} className="fam-lit-halo" />
              <path d={d} strokeWidth={thick * 1.15} className="fam-lit-core" />
              <path d={d} strokeWidth={thick * 0.3} className="fam-lit-light" transform={`translate(0 ${thick * -0.22})`} />
            </g>
          ))}
          {beads.map(({ x, y }, i) => (
            <g key={i}>
              <circle cx={x} cy={y + thick * 0.2} r={thick * 1.02} fill="#C2356A" />
              <circle cx={x} cy={y} r={thick} fill="#FF7FA8" />
              <ellipse cx={x - thick * 0.3} cy={y - thick * 0.38} rx={thick * 0.3} ry={thick * 0.18} fill="#fff" opacity=".8" transform={`rotate(-28 ${x - thick * 0.3} ${y - thick * 0.38})`} />
            </g>
          ))}
        </svg>
        {people.map((person, i) => {
          const { x, y } = tree.at.get(person.id)!;
          const style = { left: x, top: y, '--i': i } as CSSProperties;
          if (person.isUnseen) return <Knot key={person.id} style={style} />;
          const { text, isWord } = captionOf(person.id);
          return (
            <Seat
              key={person.id}
              person={person}
              look={lookOf(person.id)}
              mood={moodOf(person.id)}
              caption={text}
              isWord={isWord}
              about={aboutOf(person.id)}
              room={tree.room}
              // A family word may be wider than its place, but not wider than the tree.
              reach={{ left: x + shift.x - 3, right: crown.width - x - shift.x - 3 }}
              isFresh={isFresh(person.id)}
              isParty={isParty}
              style={style}
              onPress={(button) => onPress(person.id, button)}
            />
          );
        })}
      </div>
    </div>
  );
}

/** A place that stays empty is a knot in the ribbon, with two leaves. */
const Knot = ({ style }: { style: CSSProperties }) => (
  <svg className="fam-knot" viewBox="-30 -30 60 60" style={style} aria-hidden="true">
    <path d="M2 2C6 -20 20 -26 28 -26C28 -10 18 2 2 2Z" fill="#2E9E5B" />
    <path d="M-2 2C-6 -20 -20 -26 -28 -26C-28 -10 -18 2 -2 2Z" fill="#46B562" />
    <circle cy="2" r="12" fill="#C98A4B" /><circle cy="0" r="11.5" fill="#FFE9C2" /><ellipse cx="-4" cy="-4" rx="3.5" ry="2.2" fill="#fff" transform="rotate(-28 -4 -4)" />
  </svg>
);

interface SeatProps {
  person: Person;
  look: Look;
  mood: Mood;
  caption: string;
  isWord: boolean;
  about: string;
  room: number;
  reach: { left: number; right: number };
  isFresh: boolean;
  isParty: boolean;
  style: CSSProperties;
  onPress(button: HTMLElement): void;
}

function Seat({ person, look, mood, caption, isWord, about, room, reach, isFresh, isParty, style, onPress }: SeatProps) {
  const { t } = useLocale();
  const isMe = person.id === ME;
  const sign = SIGNS[look];
  const letters = stripTashkeel(caption).length;
  // A family word is wider than a name, but leaves the names beside it alone, unless nobody could read it then.
  const widest = Math.max(room * 1.25, Math.min(room * 1.9, letters * 6.4 + 12));
  const wide = isWord ? `min(${Math.floor(Math.max(room, Math.min(widest, reach.left + reach.right)))}px, calc(var(--label) * ${(0.8 + letters * 0.42).toFixed(2)}))` : `${Math.floor(room)}px`;
  return (
    <button type="button" className="fam-person" style={{ ...style, '--room': `${room}px` } as CSSProperties} data-id={person.id} data-look={look} data-me={isMe || undefined} data-fresh={isFresh || undefined} data-party={isParty || undefined} aria-label={about} {...usePress<HTMLButtonElement>(onPress)}>
      <span className="fam-body">
        <span className="fam-halo" />
        <span className="fam-frame"><Face someone={person} mood={mood} back={person.side} /></span>
        {isMe && <span className="fam-sign fam-star"><Icon name="star" /></span>}
        {look === 'asked' && <span className="fam-sign fam-what">{t(UNKNOWN)}</span>}
        {sign && <span key={sign} className="fam-sign" data-sign={sign}><Icon name={sign} /></span>}
      </span>
      <span className={cx('fam-name', isWord && 'fam-word')} style={{ '--wide': wide, '--shift': `${shiftFor(isWord ? Math.min(widest, letters * 10) : 0, reach).toFixed(0)}px` } as CSSProperties}>
        <FitText key={caption} data-full={caption}>{caption}</FitText>
      </span>
    </button>
  );
}

/** A wide word at the edge moves inwards. */
const shiftFor = (width: number, { left, right }: { left: number; right: number }) => Math.max(0, width / 2 - left) - Math.max(0, width / 2 - right);
