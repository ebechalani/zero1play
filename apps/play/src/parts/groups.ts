import type { IconName } from '@zero1/art';
import type { Activity, Catalog, Lang, Library, Template } from '@zero1/core';
import { defineStrings, type Phrase } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import { inBrowsingOrder } from '@zero1/studio/activity-filter.ts';

type GroupId = Template['group'];

const NAMES = defineStrings('app.worlds.groups', {
  matching: { en: 'Match and remember', fr: 'Associer et mémoriser', ar: 'مُطَابَقَةٌ وَتَذَكُّر' },
  math: { en: 'Numbers', fr: 'Nombres', ar: 'أَعْدَاد' },
  language: { en: 'Words and sounds', fr: 'Mots et sons', ar: 'كَلِمَاتٌ وَأَصْوَات' },
  logic: { en: 'Sort and think', fr: 'Trier et réfléchir', ar: 'تَصْنِيفٌ وَتَفْكِير' },
  strategy: { en: 'Board games and skill', fr: 'Jeux de société et d’adresse', ar: 'أَلْعَابُ الطَّاوِلَةِ وَالْمَهَارَة' },
  science: { en: 'Science and the world', fr: 'Sciences et découverte du monde', ar: 'اَلْعُلُومُ وَاكْتِشَافُ الْعَالَم' },
  creative: { en: 'Drawing and music', fr: 'Dessin et musique', ar: 'رَسْمٌ وَمُوسِيقَى' },
  coding: { en: 'First steps in coding', fr: 'Premiers pas en programmation', ar: 'خُطُوَاتٌ أُولَى فِي الْبَرْمَجَة' },
  digital: { en: 'Computers and safety', fr: 'Numérique et sécurité', ar: 'اَلْحَاسُوبُ وَالْأَمَان' },
});

/** What kinds of games there are, in the same groups and the same order as in the studio. Each has a round sign of its own. */
export const GROUPS: readonly { id: GroupId; name: Phrase; icon: IconName; color: ToyColor }[] = [
  { id: 'matching', name: NAMES.matching, icon: 'activities', color: 'blue' },
  { id: 'math', name: NAMES.math, icon: 'sums', color: 'orange' },
  { id: 'language', name: NAMES.language, icon: 'letters', color: 'leaf' },
  { id: 'logic', name: NAMES.logic, icon: 'jigsaw', color: 'purple' },
  { id: 'strategy', name: NAMES.strategy, icon: 'chess', color: 'coral' },
  { id: 'science', name: NAMES.science, icon: 'lab', color: 'turquoise' },
  { id: 'creative', name: NAMES.creative, icon: 'paint', color: 'yellow' },
  { id: 'coding', name: NAMES.coding, icon: 'robot', color: 'blue' },
  { id: 'digital', name: NAMES.digital, icon: 'keyboard', color: 'leaf' },
];
export const isGroup = (id: string | null): id is GroupId => GROUPS.some((group) => group.id === id);

/** An activity that was not made from one of the templates belongs to the group of its engine. */
export function groupOf({ templateId, engine }: Activity, { templates }: Pick<Catalog, 'templates'>): GroupId | null {
  return (templates.find(({ id }) => id === templateId) ?? templates.find(({ engineId }) => engineId === engine.id))?.group ?? null;
}

/** The chosen language first, then kind by kind: all games of chess stand beside each other. */
export function inKindOrder(library: Library, lang: Lang) {
  const { templates } = library.catalog;
  const engines = new Map<string, number>();
  templates.forEach(({ engineId }, index) => engines.has(engineId) || engines.set(engineId, index));
  const places = new Map(templates.map(({ id }, index) => [id, index]));
  const among = inBrowsingOrder(library, lang);
  const key = (activity: Activity) => [activity.languages.includes(lang) ? 0 : 1, engines.get(activity.engine.id) ?? 1e4, places.get(activity.templateId ?? '') ?? 1e4];
  return (a: Activity, b: Activity) => {
    const [first, second] = [key(a), key(b)];
    const at = first.findIndex((value, index) => value !== second[index]);
    return at < 0 ? among(a, b) : first[at] - second[at];
  };
}

/** The games of a group, in the order of the list that shows them. */
export const groupActivities = (library: Library, groupId: GroupId, lang: Lang): Activity[] =>
  library
    .activities()
    .filter((activity) => activity.status === 'published' && activity.languages.includes(lang) && groupOf(activity, library.catalog) === groupId)
    .sort(inKindOrder(library, lang));

/** One game of each kind first. So a short row shows how much there is. */
export function oneOfEach<T>(items: readonly T[], kindOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  const first: T[] = [];
  const others: T[] = [];
  for (const item of items) {
    const kind = kindOf(item);
    (seen.has(kind) ? others : first).push(item);
    seen.add(kind);
  }
  return [...first, ...others];
}
