import { useCallback } from 'react';
import { prepareUpload, type FileRef } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { canTryAgain, explainFile, tryOut } from '../media.ts';
import { S as L } from '../strings.ts';
import { S } from './strings.ts';

/** What a place on the page is for. It is also the first half of the type of its files. */
export type Family = 'image' | 'audio' | 'video' | 'application';

const WRONG = { image: S.notPicture, audio: S.notSound, video: S.notFilm, application: S.notAnimation };

/** Takes in one file for the thing that is open. Undefined when it cannot be used, which is explained on the screen, with a button for `again`. */
export function useTakeFile() {
  const t = useT();
  const toast = useToast();
  const workspace = useWorkspace();
  return useCallback(
    async (source: File, family: Family, again: () => void): Promise<FileRef | undefined> => {
      try {
        if (source.size === 0) return void toast.warning(t(L.fileEmpty));
        const { file, bytes, removed } = await prepareUpload(new Uint8Array(await source.arrayBuffer()), source.name);
        if (!file.mime.startsWith(`${family}/`)) return void toast.warning(t(WRONG[family]), { message: source.name });
        const { durationMs } = await tryOut(bytes, file);
        const kept = await workspace.upload(bytes, source.name);
        if (removed.length > 0) toast.info(t(L.removedForSafety), { message: removed.join(', ') });
        return { ...kept.file, ...(durationMs !== undefined && { durationMs }) };
      } catch (error) {
        console.warn(`"${source.name}" could not be taken in.`, error);
        toast.error(t(explainFile(error, source.name)), { message: source.name, action: canTryAgain(error) ? { label: t(L.tryAgain), onAction: again } : undefined });
        return undefined;
      }
    },
    [t, toast, workspace],
  );
}
