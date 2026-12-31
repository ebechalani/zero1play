// The real library of Zero1 Play without a server: words from @zero1/content, pictures
// from the workbench at /art/….
import { zCatalog, type Activity, type FileRef, type Mission, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { starterItems } from '@zero1/content/seed.ts';
import { createDemoLibrary, demoFile, type DemoLibrary } from '@zero1/engine-sdk/harness.ts';
import { ENGINES } from '@zero1/engines/logic.ts';

export const NOW = '2026-01-01T00:00:00.000Z';

/** Any picture that the build could have made. */
class ArtFiles extends Map<string, FileRef> {
  override get(name: string) {
    return demoFile(`/art/${name}.svg`, name.startsWith('backgrounds/') ? { width: 1600, height: 900 } : {});
  }
}

export function contentLibrary(): DemoLibrary {
  const items = starterItems({ files: new ArtFiles(), engines: ENGINES, now: NOW, onProblem: (error) => console.warn('Left out:', error) });
  const catalog = zCatalog.parse(CATALOG);
  const of = <T,>(kind: string) => items.filter((item) => item.kind === kind).map((item) => item.data as T);
  return createDemoLibrary(of<Resource>('resource'), { catalog, activities: of<Activity>('activity'), missions: of<Mission>('mission') });
}
