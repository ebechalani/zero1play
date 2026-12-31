import { createRng, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { boardFor, RIM, tableFor, type PieceKind } from './layout.ts';
import { map, type LandRound, type MapConfig, type WonderRound } from './logic.ts';
import { outlineOf } from './maps.ts';
import { labelsFor, linesOf } from './naming.ts';
import { paintsFor } from './paints.ts';
import { oceanAt, OCEANS } from './plan.ts';
import { WONDERS } from './countries.ts';
import { HABITATS } from './homes.ts';

const SIZES = [[340, 380], [560, 250], [390, 420], [700, 330], [900, 560], [1500, 900], [720, 860]] as const;
const LEVELS = [1, 2, 3] as const;
const planOf = (config: Record<string, unknown>, difficulty: Difficulty) =>
  map.plan(map.schema.parse(config) as MapConfig, { rng: createRng(3), rules: { shuffle: true }, difficulty, lang: 'en', resource: () => undefined } as never);

describe('the map and its tray', () => {
  for (const [width, height] of SIZES)
    it(`share ${width} x ${height}`, () => {
      for (const topic of ['continents', 'countries', 'lebanon', 'buildings'])
        for (const level of LEVELS)
          for (const round of planOf({ topic, task: 'put' }, level) as (LandRound | WonderRound)[])
            for (const scale of [1, 1.6]) {
              const isWonder = round.kind === 'wonders';
              const kind: PieceKind = isWonder ? 'thing' : round.shapes ? 'land' : 'name';
              const { frame, tray, isSide, gap, bar } = tableFor({ size: { width, height }, map: isWonder ? 'world' : round.map, ids: isWonder ? round.ids.map((id) => WONDERS[id]) : round.ids, count: round.ids.length, kind, scale, hasBar: isWonder });
              const board = { width: frame.width + 2 * RIM, height: frame.height + 2 * RIM };
              const used = isSide ? [board.width + gap + tray.width, Math.max(board.height, tray.height)] : [Math.max(board.width, tray.width), board.height + gap + tray.height];
              const where = `${topic} ${level} ${JSON.stringify({ frame, tray, isSide, kind })}`;
              expect(used[0], where).toBeLessThanOrEqual(width);
              expect(used[1] + (bar ? bar + gap : 0), where).toBeLessThanOrEqual(height);
              expect(Math.min(tray.piece.width, tray.piece.height * (kind === 'name' ? 2 : 1)), where).toBeGreaterThanOrEqual(48);
              expect(frame.width, where).toBeGreaterThan(120);
            }
    });
  it('knows where the animals live, too', () => {
    const { frame } = tableFor({ size: { width: 340, height: 380 }, map: 'continents', ids: HABITATS, count: 7, kind: 'bare', scale: 1, hasBar: false });
    expect(frame.width).toBeGreaterThan(200);
  });
  it('leaves the whole stage to a map alone', () => {
    const { frame, bar, gap } = boardFor({ width: 900, height: 560 }, 'europe', ['fr', 'gr']);
    expect(frame.height + bar + gap + 2 * RIM).toBeLessThanOrEqual(560);
    expect(frame.x).toBeGreaterThanOrEqual(0);
  });
});

describe('names on the map', () => {
  it('break where both lines are about as long', () => {
    expect(linesOf('Lebanon')).toEqual(['Lebanon']);
    expect(linesOf('United Arab Emirates')).toEqual(['United Arab', 'Emirates']);
    expect(linesOf('Baalbek-Hermel')).toEqual(['Baalbek-', 'Hermel']);
  });
  it('never cover each other and never leave the board', () => {
    const labels = labelsFor([[10, 10], [30, 14], [36, 40], [190, 95]].map(([x, y], i) => ({ id: `${i}`, text: 'Saudi Arabia', x, y, away: 8 })), { width: 200, height: 100 }, 14);
    expect(labels.length).toBeGreaterThan(1);
    for (const one of labels) {
      expect(one.x - one.width / 2).toBeGreaterThanOrEqual(0);
      expect(one.y + one.height / 2).toBeLessThanOrEqual(100);
      for (const other of labels) if (other !== one) expect(Math.abs(one.x - other.x) * 2 >= one.width + other.width || Math.abs(one.y - other.y) * 2 >= one.height + other.height).toBe(true);
    }
  });
});

describe('the water of the world', () => {
  it('knows its oceans, and keeps quiet about smaller seas', () => {
    for (const [id, points] of Object.entries(OCEANS)) for (const [x, y] of points) expect(oceanAt({ x, y })).toBe(id);
    expect(oceanAt({ x: 1040, y: 290 })).toBeUndefined();
    expect(oceanAt({ x: 860, y: 700 })).toBe('atlantic');
  });
});

describe('colours of a round', () => {
  const tintOf = (id: string) => outlineOf('lebanon').land(id).tint;
  const all = ['beirut', 'mount-lebanon', 'north', 'akkar', 'beqaa', 'baalbek-hermel', 'south', 'nabatieh'];
  it('differ between all pieces while there are enough', () => {
    const paint = paintsFor('lebanon', all.slice(0, 5), tintOf);
    expect(new Set(all.slice(0, 5).map((id) => paint(id).light)).size).toBe(5);
  });
  it('differ between neighbours even in the fullest round', () => {
    const paint = paintsFor('lebanon', all, tintOf);
    for (const [one, other] of [['mount-lebanon', 'beqaa'], ['mount-lebanon', 'north'], ['mount-lebanon', 'south'], ['mount-lebanon', 'beirut'], ['beqaa', 'baalbek-hermel'], ['north', 'akkar'], ['north', 'baalbek-hermel'], ['south', 'nabatieh'], ['beqaa', 'nabatieh']])
      expect(paint(one).light, `${one} ${other}`).not.toBe(paint(other).light);
  });
});
