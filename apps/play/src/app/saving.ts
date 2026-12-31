import { useCallback, useMemo } from 'react';
import { localDay, ZERO1_FILE_TYPES, type Activity, type Mission, type Resource, type Sequence } from '@zero1/core';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useApp, type FileToSave } from '@zero1/runtime';
import { useToast } from '@zero1/ui';
import { explainFileError } from './importing.ts';

const S = defineStrings('saving', {
  saved: { en: '"{name}" is saved', fr: '« {name} » est enregistré', ar: 'حُفظ "{name}"' },
  downloading: { en: '"{name}" is in your downloads', fr: '« {name} » est dans les téléchargements', ar: '"{name}" في مجلد التنزيلات' },
  shared: { en: '"{name}" was handed over', fr: '« {name} » a été transmis', ar: 'تمت مشاركة "{name}"' },
  failed: { en: 'The file could not be saved', fr: 'Le fichier n’a pas pu être enregistré', ar: 'تعذّر حفظ الملف' },
  /** The name of a file with everything that somebody made. */
  copy: { en: 'My activities {date}', fr: 'Mes activités {date}', ar: 'أنشطتي {date}' },
  omitted: {
    en: 'These pictures must not be passed on, so they are not in the file: {names}. Another device shows them when it has them.',
    fr: 'Ces images ne peuvent pas être transmises et ne sont pas dans le fichier : {names}. Un autre appareil les affichera s’il les a déjà.',
    ar: 'لا يُسمح بنقل هذه الصور، لذلك ليست في الملف: {names}. سيعرضها الجهاز الآخر إن كانت لديه.',
  },
});

/** Saves files and says honestly what became of them. The results are false when somebody changed their mind. */
export function useSaving() {
  const app = useApp();
  const { t, listOf, lang } = useLocale();
  const toast = useToast();

  const file = useCallback(
    /** `bytes` may be work that is still to be done, such as drawing a picture. */
    async ({ bytes, ...output }: Omit<FileToSave, 'bytes'> & { bytes: FileToSave['bytes'] | (() => Promise<FileToSave['bytes']>) }): Promise<boolean> => {
      try {
        const outcome = await app.platform.saveFile({ ...output, bytes: typeof bytes === 'function' ? await bytes() : bytes });
        if (outcome === 'cancelled') return false;
        toast.success(t(S[outcome], { name: output.name }));
        return true;
      } catch (error) {
        console.error(`${output.name} could not be saved.`, error);
        toast.error(t(S.failed), { message: t(explainFileError(error)) });
        return false;
      }
    },
    [app, t, toast],
  );
  const zero1File = useCallback(
    async (write: () => Promise<{ bytes: Uint8Array<ArrayBuffer>; fileName: string; omitted: Resource[] }>): Promise<boolean> => {
      try {
        const { bytes, fileName, omitted } = await write();
        const done = await file({ name: fileName, bytes, mime: ZERO1_FILE_TYPES['zero1.activity'].mime });
        if (done && omitted.length > 0) toast.warning(t(S.omitted, { names: listOf(omitted.map((resource) => t(resource.name))) }), { duration: null });
        return done;
      } catch (error) {
        console.error('The .zero1 file could not be written.', error);
        toast.error(t(S.failed), { message: t(explainFileError(error)) });
        return false;
      }
    },
    [file, t, toast],
  );
  /** Writes activities, or a lesson with all of its activities, into one .zero1 file. */
  const activities = useCallback((chosen: Activity[], lesson?: Sequence) => zero1File(() => app.workshop.exportActivities(chosen, lesson)), [app, zero1File]);
  /** Writes a story with all of its games into one .zero1 file. */
  const story = useCallback((chosen: Mission) => zero1File(() => app.workshop.exportStory(chosen)), [app, zero1File]);
  /** Writes all activities, lessons and stories of this device into one .zero1 file. */
  const everything = useCallback(() => zero1File(() => app.workshop.exportAll({ [lang]: t(S.copy, { date: localDay(new Date()) }) })), [app, zero1File, lang, t]);
  /** Writes an installed pack into a .zero1pack file, for a computer without the internet. */
  const pack = useCallback(
    async (packId: string): Promise<boolean> => {
      try {
        const { bytes, fileName } = await app.workshop.exportPack(packId);
        return await file({ name: fileName, bytes, mime: ZERO1_FILE_TYPES['zero1.pack'].mime });
      } catch (error) {
        console.error('The pack could not be exported.', error);
        toast.error(t(S.failed), { message: t(explainFileError(error)) });
        return false;
      }
    },
    [app, file, t, toast],
  );
  return useMemo(() => ({ file, activities, story, everything, pack }), [file, activities, story, everything, pack]);
}
