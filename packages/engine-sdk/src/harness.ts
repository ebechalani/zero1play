/**
 * For demos and tests only, so that none of it ends up in the app:
 *   import { StageHarness } from '@zero1/engine-sdk/harness.ts';
 */
export { StageHarness, type StageHarnessProps } from './harness/StageHarness.tsx';
export { createDemoLibrary, type DemoLibrary, type DemoLibraryOptions } from './harness/demoLibrary.ts';
export { DEMO_CATALOG, DEMO_IDS, demoFile, demoResource } from './harness/demoContent.ts';
