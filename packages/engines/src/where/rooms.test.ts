import { describe, expect, it } from 'vitest';
import { EDGE, planHands, planName, planPut } from './rooms.ts';

const SCREENS = [[340, 380], [360, 420], [390, 560], [560, 250], [600, 300], [620, 480], [768, 800], [1000, 600], [1100, 700], [1500, 900]] as const;

describe('where: everything fits on every screen', () => {
  it.each(SCREENS)('%i × %i', (width, height) => {
    const room = { width: width - 2 * EDGE, height: height - 2 * EDGE };
    for (const scale of [1, 1.3]) {
      for (const count of [2, 3, 4]) {
        for (const [hasPictures, isLong] of [[true, false], [false, false], [true, true], [false, true]]) {
          const { isWide, gap, ask, frame, scene, cols, tile, mini } = planName({ width, height }, count, hasPictures, scale, isLong);
          const rows = Math.ceil(count / cols);
          const sceneWidth = scene.width + 2 * frame;
          const sceneHeight = ask + gap + scene.height + 2 * frame;
          const answers = rows * tile.height + (rows - 1) * gap;
          expect(isWide ? sceneWidth + gap + tile.width : Math.max(sceneWidth, cols * tile.width + (cols - 1) * gap)).toBeLessThanOrEqual(room.width + 1);
          expect(isWide ? Math.max(sceneHeight, answers) : sceneHeight + gap + answers).toBeLessThanOrEqual(room.height + 1);
          expect(Math.min(tile.width, tile.height)).toBeGreaterThanOrEqual(48);
          expect(scene.width).toBeGreaterThan(200);
          expect(scene.height).toBeGreaterThan(110);
          expect(mini.width).toBeLessThan(tile.width);
          expect(mini.height).toBeLessThan(tile.height);
        }
      }
      const put = planPut({ width, height }, scale);
      expect(put.piece).toBeGreaterThanOrEqual(64);
      expect(put.isWide ? put.scene.width + 2 * put.frame + put.gap + put.tray.width : put.scene.width + 2 * put.frame).toBeLessThanOrEqual(room.width + 1);
      expect(put.ask + put.gap + put.scene.height + 2 * put.frame + (put.isWide ? 0 : put.gap + put.tray.height)).toBeLessThanOrEqual(room.height + 1);
      expect(put.scene.height).toBeGreaterThan(130);

      const hands = planHands({ width, height }, scale);
      expect(hands.isWide ? hands.hand + 2 * (hands.answer.width + hands.gap) : Math.max(hands.hand, 2 * hands.answer.width + hands.gap)).toBeLessThanOrEqual(room.width + 1);
      expect(hands.isWide ? Math.max(hands.hand, hands.answer.height) : hands.hand + hands.gap + hands.answer.height).toBeLessThanOrEqual(room.height + 1);
      expect(Math.min(hands.answer.width, hands.answer.height)).toBeGreaterThanOrEqual(96);
    }
  });
});
