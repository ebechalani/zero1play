import type { CORE_IDS } from '../ids.ts';
import { group } from './define.ts';

export default group<typeof CORE_IDS['clothes']>(
  { kind: 'object', category: 'clothes', tags: ['clothes', 'getting dressed', 'wear'], attributes: { living: 'non-living', made: 'human-made' }, worlds: ['life-city'] },
  {
    hat: { words: ['hat/hats', 'chapeau/chapeaux', 'قُبَّعَة/قُبَّعَات'], attributes: { color: 'yellow', season: 'summer' }, tags: ['sun hat', 'straw hat', 'head', 'summer'], related: ['sun'] },
    shirt: { words: ['shirt/shirts', 'tee-shirt/tee-shirts', 'قَمِيص/قُمْصَان'], attributes: { color: 'green' }, tags: ['T-shirt', 'top'] },
    shoe: { words: ['shoe/shoes', 'chaussure/chaussures', 'حِذَاء/أَحْذِيَة'], attributes: { color: 'blue' }, tags: ['trainer', 'sneaker', 'foot', 'feet', 'laces'], related: ['socks'] },
    socks: { words: ['socks/socks', 'chaussettes/chaussettes', 'جَوَارِب/جَوَارِب'], attributes: { color: 'pink' }, tags: ['foot', 'feet', 'pair'], related: ['shoe'] },
    gloves: { words: ['gloves/gloves', 'gants/gants', 'قُفَّازَات/قُفَّازَات'], attributes: { color: 'red', season: 'winter' }, tags: ['hand', 'winter', 'cold', 'pair'], related: ['hand'] },
  },
);
