import { describe, expect, it } from 'vitest';
import type { ContentOffer, InstalledPack, OfferedPack, PackSummary } from '@zero1/core';
import { arrange, findPack } from './shelf.ts';

const summary = (id: string, name: string, season: PackSummary['season'] = null) => ({ id, name: { en: name }, season }) as PackSummary;
const installed = (id: string, name: string) => ({ id, summary: summary(id, name) }) as InstalledPack;
const offered = (id: string, name: string, more: Partial<OfferedPack> = {}): OfferedPack => ({ summary: summary(id, name), downloadBytes: 10, compatible: true, ...more });
const offer = (parts: Partial<ContentOffer>): ContentOffer => ({ release: 2, publishedAt: '', title: {}, notes: {}, updates: [], available: [], rolledBack: [], ...parts });
const job = (packIds: string[], status: 'downloading' | 'paused') => ({ packIds, status, doneBytes: 1, totalBytes: 2, doneFiles: 0, totalFiles: 1 });

describe('the shelf of packs', () => {
  it('shows the big collection first, then by name', () => {
    const { ready } = arrange({ installed: [installed('pack-space', 'Space'), installed('pack-farm', 'Farm'), installed('zero1-core', 'Zero1')], offer: null, job: null }, 'en');
    expect(ready.map((pack) => pack.id)).toEqual(['zero1-core', 'pack-farm', 'pack-space']);
    expect(ready.every((pack) => pack.state === 'ready')).toBe(true);
  });

  it('puts packs of the season before the others, and only as long as it lasts', () => {
    const winter = { ...installed('w', 'Winter'), summary: summary('w', 'Winter', { from: '11-15', to: '01-15' }) };
    const order = (today: Date) => arrange({ installed: [installed('a', 'Animals'), winter, installed('z', 'Zoo')], offer: null, job: null }, 'en', today).ready.map((pack) => pack.id);
    expect(order(new Date(2026, 11, 24))).toEqual(['w', 'a', 'z']);
    expect(order(new Date(2027, 5, 24))).toEqual(['a', 'w', 'z']);
  });

  it('tells an update from something new, and what a newer app is needed for', () => {
    const state = {
      installed: [installed('farm', 'Farm'), installed('space', 'Space')],
      offer: offer({ updates: [offered('farm', 'Farm'), offered('space', 'Space', { compatible: false, reason: 'app' })], available: [offered('sea', 'Sea'), offered('ice', 'Ice', { compatible: false })] }),
      job: null,
    };
    expect(Object.fromEntries([...arrange(state, 'en').ready, ...arrange(state, 'en').available].map((pack) => [pack.id, pack.state]))).toEqual({
      farm: 'update',
      space: 'ready',
      ice: 'too-new',
      sea: 'new',
    });
  });

  it('follows a download', () => {
    const state = { installed: [], offer: offer({ available: [offered('sea', 'Sea')] }) };
    expect(findPack({ ...state, job: job(['sea'], 'downloading') }, 'sea')?.state).toBe('loading');
    expect(findPack({ ...state, job: job(['sea'], 'paused') }, 'sea')?.state).toBe('paused');
    expect(findPack({ ...state, job: null }, 'forest')).toBeUndefined();
  });

  it('marks versions that were taken back on this device', () => {
    const state = { installed: [installed('farm', 'Farm')], offer: offer({ rolledBack: [offered('farm', 'Farm')] }), job: null };
    expect(findPack(state, 'farm')).toMatchObject({ state: 'update', takenBack: true });
  });
});
