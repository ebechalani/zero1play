import { describeStorage } from './contract.ts';
import { createMemoryStorage } from './memory.ts';

describeStorage('memory', async () => ({ open: async () => createMemoryStorage() }), { survivesRestart: false });
