import { useEffect, useEffectEvent, useState } from 'react';
import { useLocation } from 'react-router';
import { Icon } from '@zero1/art';
import { defineStrings, useT } from '@zero1/i18n';
import { useApp, type OpenedFile } from '@zero1/runtime';
import { shelfFor, useOpenFiles } from './importing.ts';
import { useGo } from './navigation.ts';
import { isCalm, paths } from './paths.ts';

const S = defineStrings('import.drop', {
  letGo: { en: 'Let go to open', fr: 'Relâchez pour ouvrir', ar: 'أفلت لفتح الملف' },
});

const isOurs = (file: { name: string }) => /\.zero1(pack)?$/i.test(file.name);

/**
 * Files that arrive from outside: a double click on an activity, a share sheet, or a
 * file dropped on the window. A story, a lesson or a single activity starts right away.
 */
export function OpenedFiles() {
  const { platform } = useApp();
  const open = useOpenFiles();
  const go = useGo();
  const t = useT();
  const { pathname } = useLocation();
  const [hovering, setHovering] = useState(false);

  const receive = useEffectEvent(async (files: OpenedFile[]) => {
    const content = await open(files);
    const last = content.at(-1);
    if (!last) return;
    if (last.kind === 'pack') return void go(paths.pack(last.pack.id));
    const { isCopy, activities, lessons, stories } = last;
    if (isCopy) return void go(paths.shelf(shelfFor(last)));
    if (stories.length > 0) return void go(paths.story(stories[0].id, paths.shelf('stories')));
    if (lessons.length > 0) return void go(paths.lesson(lessons[0].id, paths.shelf('lessons')));
    if (activities.length === 1) return void go(paths.play(activities[0].id, paths.activities));
    void go(paths.activities);
  });
  useEffect(() => platform.onFilesOpened((files) => void receive(files)), [platform]);

  const canDrop = isCalm(pathname);
  useEffect(() => {
    // Screens with their own drop area call preventDefault first and are left alone.
    const holdsFiles = (event: DragEvent) => !event.defaultPrevented && event.dataTransfer?.types.includes('Files');
    const over = (event: DragEvent) => {
      if (!holdsFiles(event)) return setHovering(false);
      event.preventDefault();
      // Whoever is in the middle of something goes on with it. Without this the browser would leave the app to show the file.
      if (canDrop) setHovering(true);
      else event.dataTransfer!.dropEffect = 'none';
    };
    const leave = (event: DragEvent) => event.relatedTarget === null && setHovering(false);
    const drop = (event: DragEvent) => {
      setHovering(false);
      if (!holdsFiles(event)) return;
      event.preventDefault();
      const files = [...(event.dataTransfer?.files ?? [])].filter(isOurs);
      void Promise.all(files.map(async (file) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }))).then(receive);
    };
    addEventListener('dragover', over);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragover', over);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
    };
  }, [canDrop]);

  if (!hovering) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-ink/40 p-6">
      <p className="flex items-center gap-3 rounded-full bg-white px-8 py-5 font-display text-2xl font-semibold shadow-lift">
        <Icon name="import" />
        {t(S.letGo)}
      </p>
    </div>
  );
}
