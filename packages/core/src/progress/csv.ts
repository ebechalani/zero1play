import { pickText, stripTashkeel, type Lang } from '../lang.ts';
import type { Activity, Attempt, Profile } from '../schema/index.ts';
import { inOrder } from './plays.ts';
import { localDay } from './summary.ts';

/* A table for grown-ups, so Arabic is written without vowel marks, as in any other spreadsheet. */

const COLUMNS: Record<Lang, string[]> = {
  en: ['Date', 'Time', 'Child', 'Activity', 'Level', 'Finished', 'Stars', 'Right first time', 'Questions', 'Mistakes', 'Hints', 'Duration (seconds)'],
  fr: ['Date', 'Heure', 'Enfant', 'Activité', 'Niveau', 'Terminé', 'Étoiles', 'Réussies du premier coup', 'Questions', 'Erreurs', 'Indices', 'Durée (secondes)'],
  ar: ['التاريخ', 'الوقت', 'الطفل', 'النشاط', 'المستوى', 'مكتمل', 'النجوم', 'صحيحة من المحاولة الأولى', 'الأسئلة', 'الأخطاء', 'التلميحات', 'المدة (بالثواني)'],
};
const WORDS: Record<Lang, { yes: string; no: string; deletedActivity: string; deletedChild: string }> = {
  en: { yes: 'Yes', no: 'No', deletedActivity: 'Deleted activity', deletedChild: 'Deleted profile' },
  fr: { yes: 'Oui', no: 'Non', deletedActivity: 'Activité supprimée', deletedChild: 'Profil supprimé' },
  ar: { yes: 'نعم', no: 'لا', deletedActivity: 'نشاط محذوف', deletedChild: 'ملف محذوف' },
};

/**
 * Results as a table for Excel, Numbers or LibreOffice, oldest first. Pass `;` as
 * separator where the comma is the decimal sign, as in French Excel, otherwise
 * everything lands in one column there.
 */
export function attemptsToCsv(
  attempts: readonly Attempt[],
  activities: readonly Pick<Activity, 'id' | 'title'>[],
  profiles: readonly Pick<Profile, 'id' | 'name'>[],
  lang: Lang,
  separator: ',' | ';' = ',',
): string {
  const words = WORDS[lang];
  const titles = new Map(activities.map((activity) => [activity.id, pickText(activity.title, lang)]));
  const names = new Map(profiles.map((profile) => [profile.id, profile.name]));
  const rows = inOrder(attempts).map((play) => [
    ...dayAndTime(play.startedAt),
    names.get(play.profileId) ?? words.deletedChild,
    titles.get(play.activityId) ?? words.deletedActivity,
    play.difficulty,
    play.completed ? words.yes : words.no,
    play.stars,
    play.firstTry,
    play.questions,
    play.mistakes,
    play.hints,
    Math.round(play.durationMs / 1000),
  ]);
  // The byte order mark tells Excel that this is UTF-8. Without it, accents and Arabic turn into noise.
  return `\uFEFF${[COLUMNS[lang], ...rows].map((row) => row.map((value) => cell(value, lang)).join(separator)).join('\r\n')}\r\n`;
}

/** On the clock of this device. A damaged time leaves its cells empty, because a made-up one would look like a result. */
function dayAndTime(timestamp: string): [day: string, time: string] {
  const start = new Date(timestamp);
  if (Number.isNaN(start.getTime())) return ['', ''];
  return [localDay(start), `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`];
}

function cell(value: string | number, lang: Lang): string {
  if (typeof value === 'number') return String(value);
  const text = lang === 'ar' ? stripTashkeel(value) : value;
  // Spreadsheets run text that starts like this as a formula, even between quotes. An apostrophe keeps it text.
  const safe = /^[\s]*[=+\-@＝＋－＠]|^[\t\r\n]/.test(text) ? `'${text}` : text;
  return /[",;\r\n\t]|^\s|\s$/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
