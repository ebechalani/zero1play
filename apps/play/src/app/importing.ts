import { useCallback } from 'react';
import { ContentError, Zero1FileError, type LocalizedText } from '@zero1/core';
import { definePlural, defineStrings, useLocale } from '@zero1/i18n';
import { useApp, type ImportOutcome, type OpenedContent, type OpenedFile } from '@zero1/runtime';
import { useToast } from '@zero1/ui';
import { useGo } from './navigation.ts';
import { paths } from './paths.ts';

const S = defineStrings('import', {
  added: { en: '"{name}" was added', fr: '« {name} » est dans vos activités', ar: 'أُضيف "{name}"' },
  copyAdded: { en: 'Everything from the file was added', fr: 'Tout le contenu du fichier est dans vos activités', ar: 'أُضيف كل ما في الملف' },
  copyCounted: {
    en: 'Games: {games} · Lessons: {lessons} · Stories: {stories}',
    fr: 'Jeux : {games} · Leçons : {lessons} · Histoires : {stories}',
    ar: 'الألعاب: {games} · الدروس: {lessons} · القصص: {stories}',
  },
  packAdded: { en: 'The pack "{name}" is ready', fr: 'Le pack « {name} » est prêt', ar: 'الحزمة "{name}" جاهزة' },
  packKnown: { en: 'The pack "{name}" was already installed', fr: 'Le pack « {name} » était déjà installé', ar: 'الحزمة "{name}" مثبتة من قبل' },
  packNewer: {
    en: 'This device already has a newer version of "{name}"',
    fr: 'Cet appareil a déjà une version plus récente de « {name} »',
    ar: 'يحتوي هذا الجهاز على نسخة أحدث من "{name}"',
  },
  failed: { en: '"{name}" could not be opened', fr: '« {name} » n’a pas pu être ouvert', ar: 'تعذّر فتح "{name}"' },
  untrusted: {
    en: 'This app does not know who made this pack, so it was not installed.',
    fr: 'Cette application ne sait pas qui a créé ce pack. Il n’a pas été installé.',
    ar: 'لا يعرف هذا التطبيق من صنع هذه الحزمة، لذلك لم تُثبَّت.',
  },
  incompatible: {
    en: 'This pack needs a newer version of the app.',
    fr: 'Ce pack nécessite une version plus récente de l’application.',
    ar: 'تحتاج هذه الحزمة إلى نسخة أحدث من التطبيق.',
  },
  full: {
    en: 'There is not enough room on this device.',
    fr: 'Il n’y a pas assez de place sur cet appareil.',
    ar: 'لا توجد مساحة كافية على هذا الجهاز.',
  },
  unexpected: {
    en: 'Something went wrong on this device. Nothing was changed.',
    fr: 'Un problème est survenu sur cet appareil. Rien n’a été modifié.',
    ar: 'حدث خطأ على هذا الجهاز. لم يتغير شيء.',
  },
  missing: {
    en: 'These pictures were not in the file: {names}.',
    fr: 'Ces images n’étaient pas dans le fichier : {names}.',
    ar: 'هذه الصور لم تكن في الملف: {names}.',
  },
  inPack: {
    en: 'They are in the pack "{name}", which you can download.',
    fr: 'Elles se trouvent dans le pack « {name} », que vous pouvez télécharger.',
    ar: 'تجدها في الحزمة "{name}" التي يمكنك تنزيلها.',
  },
  seePack: { en: 'See the pack', fr: 'Voir le pack', ar: 'عرض الحزمة' },
});
const ADDED = definePlural('import.activities', {
  en: { one: '{count} activity was added', other: '{count} activities were added' },
  fr: { one: '{count} activité a été ajoutée', other: '{count} activités ont été ajoutées' },
  ar: { zero: 'لم يُضف أي نشاط', one: 'أُضيف نشاط واحد', two: 'أُضيف نشاطان', few: 'أُضيفت {count} أنشطة', many: 'أُضيف {count} نشاطًا', other: 'أُضيف {count} نشاط' },
});

/** What to tell somebody whose file could not be used. */
export function explainFileError(error: unknown): LocalizedText {
  if (error instanceof Zero1FileError) return error.friendly;
  if (error instanceof ContentError) {
    if (error.code === 'untrusted') return S.untrusted;
    if (error.code === 'incompatible') return S.incompatible;
    if (error.code === 'storage-full') return S.full;
  }
  return error instanceof Error && error.name === 'StorageFullError' ? S.full : S.unexpected;
}

/** The shelf where somebody finds what was added. A lesson and a story bring their games along, a copy of everything begins with the games. */
export function shelfFor({ isCopy, activities, lessons, stories }: ImportOutcome): 'games' | 'lessons' | 'stories' {
  if (isCopy && activities.length > 0) return 'games';
  return stories.length > 0 ? 'stories' : lessons.length > 0 ? 'lessons' : 'games';
}

/**
 * Opens .zero1 and .zero1pack files and says what happened. Returns what could be
 * opened, so the caller can show it or start it.
 */
export function useOpenFiles() {
  const app = useApp();
  const { t, tn, n, listOf } = useLocale();
  const toast = useToast();
  const go = useGo();
  return useCallback(
    async (files: OpenedFile[]): Promise<OpenedContent[]> => {
      const opened: OpenedContent[] = [];
      for (const { name, bytes } of files) {
        try {
          const content = await app.openFile(bytes);
          opened.push(content);
          if (content.kind === 'pack') {
            const text = { installed: S.packAdded, 'already-installed': S.packKnown, 'newer-installed': S.packNewer }[content.result];
            toast.show({ title: t(text, { name: t(content.pack.name) }), tone: content.result === 'installed' ? 'success' : 'info' });
            continue;
          }
          const { isCopy, activities, lessons, stories, missing, warnings } = content;
          // Often the pictures belong to a pack that is waiting to be downloaded.
          const { offer } = app.content.getState();
          const pack = offer?.available.find(({ summary, compatible }) => compatible && missing.some((resource) => resource.pack?.id === summary.id))?.summary;
          const notes = [
            ...(isCopy ? [t(S.copyCounted, { games: n(activities.length), lessons: n(lessons.length), stories: n(stories.length) })] : []),
            ...(missing.length > 0 ? [t(S.missing, { names: listOf(missing.slice(0, 5).map((resource) => t(resource.name))) })] : []),
            ...(pack ? [t(S.inPack, { name: t(pack.name) })] : []),
            ...warnings.slice(0, 3).map((warning) => `${t(warning.subject)}: ${t(warning.message)}`),
          ];
          // A story and a lesson bring their games along.
          const one = stories[0] ?? lessons[0] ?? (activities.length === 1 ? activities[0] : null);
          toast.show({
            title: isCopy ? t(S.copyAdded) : one ? t(S.added, { name: t(one.title) }) : tn(ADDED, activities.length),
            message: notes.join(' ') || undefined,
            tone: missing.length + warnings.length > 0 ? 'warning' : 'success',
            action: pack && { label: t(S.seePack), onAction: () => void go(paths.pack(pack.id)) },
          });
        } catch (error) {
          console.warn(`${name} could not be opened.`, error);
          toast.error(t(S.failed, { name }), { message: t(explainFileError(error)) });
        }
      }
      return opened;
    },
    [app, t, tn, n, toast, go],
  );
}
