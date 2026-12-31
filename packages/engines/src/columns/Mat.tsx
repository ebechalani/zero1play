import type { CSSProperties } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { isThere, type Block, type Lane } from './lanes.ts';
import { blockWidth, FIVE_GAP, GROUP_GAP, LANE_HEIGHT, LANE_PAD, laneWidth, MAT_EDGE } from './room.ts';
import { PLACES, S } from './strings.ts';

export interface MatProps {
  lanes: Lane[];
  /** How many towers each group of a lane needs at the most. */
  towers: number[][];
  /** The lanes that have room, the largest place first. */
  places: number[];
  active: number | null;
  /** Something here wants to be touched: a full tower, or a ten that can be broken. */
  loose: { place: number; id: string | null } | null;
  onPress(place: number): void;
}

const LOOKS = ['cube', 'rod', 'plate', 'crate', 'crate'];

/** A tray with a lane for every place, as in the sum: the ones are on the right. */
export function Mat({ lanes, towers, places, active, loose, onPress }: MatProps) {
  return (
    <div className="cs-mat" dir="ltr" style={{ '--edge': MAT_EDGE } as CSSProperties}>
      {places.map((place) => (
        <LaneView key={place} lane={lanes[place]} towers={towers[place]} isActive={place === active} loose={loose?.place === place ? (loose.id ?? 'tower') : null} onPress={onPress} />
      ))}
    </div>
  );
}

function LaneView({ lane: { place, groups }, towers, isActive, loose, onPress }: { lane: Lane; towers: number[]; isActive: boolean; loose: string | null; onPress(place: number): void }) {
  const { t, n } = useLocale();
  const press = usePress<HTMLButtonElement>(() => onPress(place));
  const count = groups.map((group) => group.filter(isThere).length);
  const width = blockWidth(place, towers.reduce((a, b) => a + b));
  return (
    <button type="button" className="cs-lane" data-active={isActive || undefined} data-loose={loose ? '' : undefined} data-place={place}
      aria-label={t(S.blocks, { place: t(PLACES[place]), count: count.map(n).join(' − ') })}
      style={{ '--lane-w': laneWidth(place, towers), '--lane-h': LANE_HEIGHT, '--block-w': width } as CSSProperties} {...press}>
      <span className="cs-sign" data-look={LOOKS[place]} data-tone="sign" />
      {groups.map((group, k) => {
        const left = LANE_PAD + towers.slice(0, k).reduce((sum, many) => sum + many * (width + 0.12) + GROUP_GAP, 0);
        let standing = 0;
        return group.map((block, i) => {
          const isHere = isThere(block);
          const index = isHere ? standing++ : i;
          const isLoose = loose === block.id || (loose === 'tower' && isHere && index < 10);
          return <BlockView key={block.id} block={block} look={LOOKS[place]} index={i} isLoose={isLoose} {...spotOf(block, index, left, width, laneWidth(place, towers))} />;
        });
      })}
    </button>
  );
}

/** Where a block stands in its lane, or where it went. In cubes, from the lower left corner. */
function spotOf({ state }: Block, index: number, left: number, width: number, lane: number) {
  const level = index % 10;
  const x = left + Math.floor(index / 10) * (width + 0.12);
  const y = level + (level > 4 ? FIVE_GAP : 0);
  if (state === 'bundled') return { x: x - lane * 0.8, y: 3 + level * 0.3 };
  if (state === 'broken') return { x: x + lane * 0.8, y };
  if (state === 'taken') return { x, y: y + 1.6 };
  return { x, y };
}

function BlockView({ block: { tone, state, comes }, look, index, isLoose, x, y }: { block: Block; look: string; index: number; isLoose: boolean; x: number; y: number }) {
  return (
    <span className="cs-spot" data-state={state} style={{ '--bx': x, '--by': y, '--i': index % 10 } as CSSProperties}>
      <span className="cs-block" data-look={look} data-tone={tone} data-comes={comes} data-loose={isLoose || undefined} />
    </span>
  );
}
