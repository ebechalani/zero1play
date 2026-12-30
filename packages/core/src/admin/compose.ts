import type { PackDraft } from '../content/index.ts';
import type { ConfigIssue, EngineLogic } from '../engine.ts';
import { LANGS, pickText, type Lang, type LocalizedText } from '../lang.ts';
import { usedResourceIds } from '../magic/index.ts';
import {
  CORE_PACK_ID,
  EMPTY_CATALOG,
  PICTURE_KINDS,
  zCatalog,
  type Activity,
  type Catalog,
  type Mission,
  type Resource,
  type Sequence,
} from '../schema/index.ts';
import { createRng } from '../util/rng.ts';
import { ITEM_SCHEMAS, type AdminItem, type ItemKind, type PackItem, type PublishProblem } from './types.ts';

/** Kinds that become a list of the catalogue with the same shape. */
const CATALOG_LISTS = {
  world: 'worlds',
  category: 'categories',
  attribute: 'attributes',
  tag: 'tags',
  skill: 'skills',
  theme: 'themes',
  template: 'templates',
  curriculum: 'curriculum',
  reward: 'rewards',
  collection: 'collections',
  translation: 'translations',
} as const satisfies Partial<Record<ItemKind, keyof Catalog>>;

export interface ComposeInput {
  /** Every item that is not deleted, drafts included. */
  items: AdminItem[];
  engines: Readonly<Record<string, EngineLogic>>;
}

export interface Composition {
  packs: PackDraft[];
  /** Any `error` means the content must not be published. */
  problems: PublishProblem[];
}

const say = (en: string, fr: string, ar: string): LocalizedText => ({ en, fr, ar });
const perLang = (write: (lang: Lang) => string): LocalizedText => Object.fromEntries(LANGS.map((lang) => [lang, write(lang)]));

/**
 * Turns what the administrators edited into complete packs, and finds everything
 * that would disappoint a child: missing pictures, unfinished activities, broken
 * references. Used before every preview and every release, on every backend.
 */
export function composePacks({ items, engines }: ComposeInput): Composition {
  const problems: PublishProblem[] = [];
  const report = (level: PublishProblem['level'], message: LocalizedText, kind?: ItemKind, id?: string) => problems.push({ level, message, kind, id });

  // 1. Only items that match their schema take part.
  const valid = new Map<string, AdminItem>();
  for (const item of items) {
    const parsed = ITEM_SCHEMAS[item.kind].safeParse(item.data);
    if (parsed.success) valid.set(`${item.kind}:${item.id}`, { ...item, data: parsed.data } as AdminItem);
    else if (item.status === 'published') {
      const [issue] = parsed.error.issues;
      const where = `${issue.path.join('.')}: ${issue.message}`;
      report('error', say(`"${item.id}" is not valid (${where}).`, `« ${item.id} » n'est pas valide (${where}).`, `العنصر "${item.id}" غير صالح (${where}).`), item.kind, item.id);
    }
  }
  const of = <T>(kind: ItemKind, status: 'published' | 'any' = 'published') =>
    [...valid.values()].filter((item) => item.kind === kind && (status === 'any' || item.status === 'published')).map((item) => ({ item, data: item.data as T }));
  const get = <T>(kind: ItemKind, id: string) => {
    const item = valid.get(`${kind}:${id}`);
    return item && { item, data: item.data as T };
  };

  // 2. The catalogue.
  const lists: Record<string, unknown> = {};
  for (const [kind, key] of Object.entries(CATALOG_LISTS)) {
    const list = of<{ id: string; order?: number }>(kind as ItemKind).map(({ data }) => data);
    lists[key] = list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id));
  }
  const difficulty = of<{ presets: Catalog['difficulty'] }>('difficulty').at(0)?.data.presets ?? EMPTY_CATALOG.difficulty;
  const catalog = zCatalog.parse({ ...lists, difficulty });

  // 3. Pictures. A hidden picture is no longer offered, but still travels with the
  //    activities that use it. A draft is not ready for anybody.
  const resourceProblems = new Set<string>();
  const usable = (id: string): Resource | undefined => {
    const found = get<Resource>('resource', id);
    if (!found || found.item.status === 'draft') return undefined;
    return { ...found.data, status: found.item.status, version: found.item.version };
  };
  const checkResource = (resource: Resource) => {
    if (resourceProblems.has(resource.id)) return;
    resourceProblems.add(resource.id);
    const name = (lang: Lang) => pickText(resource.name, lang) || resource.id;
    const needsPicture = PICTURE_KINDS.includes(resource.kind) || resource.kind === 'background';
    if (needsPicture && !resource.image && !resource.rig) {
      report('error', say(`"${name('en')}" has no picture.`, `« ${name('fr')} » n'a pas d'image.`, `"${name('ar')}" بلا صورة.`), 'resource', resource.id);
    }
    const missing = LANGS.filter((lang) => !resource.name[lang]?.trim());
    if (missing.length > 0) {
      const codes = missing.join(', ').toUpperCase();
      report('warning', say(`"${name('en')}" has no name in: ${codes}.`, `« ${name('fr')} » n'a pas de nom en : ${codes}.`, `"${name('ar')}" بلا اسم في: ${codes}.`), 'resource', resource.id);
    }
  };

  // 4. Activities, checked by the engine that will play them.
  const activities = new Map<string, Activity>();
  const pictures = new Map<string, Set<string>>();
  for (const { item, data } of of<Activity>('activity')) {
    const activity: Activity = { ...data, status: 'published', version: item.version, origin: 'zero1', snapshots: [] };
    const title = (lang: Lang) => pickText(activity.title, lang) || activity.id;
    const fail = (write: (lang: Lang) => string) => report('error', perLang(write), 'activity', activity.id);
    const engine = engines[activity.engine.id];
    if (!engine) {
      fail((lang) => ({ en: `"${title(lang)}" needs a game that does not exist: ${activity.engine.id}.`, fr: `« ${title(lang)} » utilise un jeu qui n'existe pas : ${activity.engine.id}.`, ar: `"${title(lang)}" يحتاج إلى لعبة غير موجودة: ${activity.engine.id}.` })[lang]);
      continue;
    }
    const config = engine.schema.safeParse(activity.config);
    if (!config.success) {
      fail((lang) => ({ en: `The content of "${title(lang)}" is not valid.`, fr: `Le contenu de « ${title(lang)} » n'est pas valide.`, ar: `محتوى "${title(lang)}" غير صالح.` })[lang]);
      continue;
    }
    const used = usedResourceIds(activity, engines);
    const absent = used.filter((id) => !usable(id));
    for (const id of absent) {
      const label = (lang: Lang) => pickText(get<Resource>('resource', id)?.data.name, lang) || id;
      fail((lang) => ({ en: `"${title(lang)}" uses "${label(lang)}", which is missing or still a draft.`, fr: `« ${title(lang)} » utilise « ${label(lang)} », absent ou encore à l'état de brouillon.`, ar: `"${title(lang)}" يستخدم "${label(lang)}"، وهو مفقود أو ما زال مسودة.` })[lang]);
    }
    if (absent.length > 0) continue;
    const issues: ConfigIssue[] = LANGS.filter((lang) => activity.languages.includes(lang)).flatMap((lang) =>
      engine.validate(config.data, { lang, numerals: 'western', difficulty: activity.difficulty, rules: activity.rules, rng: createRng(1), catalog, resource: usable }),
    );
    for (const issue of new Map(issues.map((entry) => [JSON.stringify(entry.message), entry])).values()) {
      report(issue.level, perLang((lang) => `${title(lang)}: ${pickText(issue.message, lang)}`), 'activity', activity.id);
    }
    activities.set(activity.id, { ...activity, engine: { id: engine.id, version: engine.version }, config: config.data as Activity['config'] });
    pictures.set(activity.id, new Set(used));
  }

  // 5. Lessons and missions only make sense with their activities.
  const sequences = new Map<string, Sequence>();
  for (const { item, data } of of<Sequence>('sequence')) {
    const steps = data.steps.filter((step) => activities.has(step.activityId));
    if (steps.length < data.steps.length) {
      const count = data.steps.length - steps.length;
      report('warning', perLang((lang) => ({ en: `"${pickText(data.title, lang)}" skips unpublished activities: ${count}.`, fr: `« ${pickText(data.title, lang)} » ignore des activités non publiées : ${count}.`, ar: `"${pickText(data.title, lang)}" يتخطى أنشطة غير منشورة: ${count}.` })[lang]), 'sequence', item.id);
    }
    if (steps.length > 0) sequences.set(item.id, { ...data, steps, version: item.version, status: 'published' });
  }
  const missions = new Map<string, Mission>();
  for (const { item, data } of of<Mission>('mission')) {
    const scenes = new Set(data.scenes.map((scene) => scene.id));
    const targets = [data.startId, ...data.scenes.flatMap((scene) => (scene.type === 'ending' ? [] : [scene.next, scene.type === 'activity' ? scene.nextIfHard : null]))];
    const broken =
      targets.some((id) => id && !scenes.has(id)) || data.scenes.some((scene) => scene.type === 'activity' && !activities.has(scene.activityId));
    if (broken) {
      report('error', perLang((lang) => ({ en: `The story "${pickText(data.title, lang)}" leads to a scene or activity that does not exist.`, fr: `L'histoire « ${pickText(data.title, lang)} » mène à une scène ou une activité qui n'existe pas.`, ar: `القصة "${pickText(data.title, lang)}" تؤدي إلى مشهد أو نشاط غير موجود.` })[lang]), 'mission', item.id);
      continue;
    }
    missions.set(item.id, { ...data, version: item.version, status: 'published' });
  }

  // 6. Packs. Each one carries everything it needs.
  const inCore = (kind: ItemKind, id: string) => valid.get(`${kind}:${id}`)?.inCore === true;
  const collect = (wanted: { resources: string[]; activities: string[]; sequences: string[]; missions: string[] }) => {
    const chosenSequences = wanted.sequences.flatMap((id) => sequences.get(id) ?? []);
    const chosenMissions = wanted.missions.flatMap((id) => missions.get(id) ?? []);
    const activityIds = new Set([
      ...wanted.activities,
      ...chosenSequences.flatMap((sequence) => sequence.steps.map((step) => step.activityId)),
      ...chosenMissions.flatMap((mission) => mission.scenes.flatMap((scene) => (scene.type === 'activity' ? [scene.activityId] : []))),
    ]);
    const chosenActivities = [...activityIds].flatMap((id) => activities.get(id) ?? []);
    const resourceIds = new Set([
      ...wanted.resources,
      ...chosenActivities.flatMap((activity) => [...(pictures.get(activity.id) ?? [])]),
      ...chosenMissions.flatMap((mission) =>
        mission.scenes.flatMap((scene) => [
          ...('backgroundId' in scene ? [scene.backgroundId, scene.propId] : []),
          ...(scene.type === 'dialogue' ? scene.lines.map((line) => line.speaker) : []),
        ]),
      ),
    ]);
    const chosenResources = [...resourceIds].flatMap((id) => (id ? (usable(id) ?? []) : []));
    chosenResources.forEach(checkResource);
    const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1);
    return {
      resources: chosenResources.sort(byId),
      activities: chosenActivities.sort(byId),
      sequences: chosenSequences.sort(byId),
      missions: chosenMissions.sort(byId),
    };
  };

  const catalogPictures = [
    ...catalog.worlds.flatMap((world) => [world.backgroundId, ...world.surprises.map((surprise) => surprise.resourceId)]),
    ...catalog.categories.map((category) => category.coverId),
    ...catalog.attributes.flatMap((attribute) => attribute.values.map((value) => value.iconId)),
    ...catalog.themes.flatMap((theme) => [theme.backgroundId, theme.characterId, ...theme.objectIds]),
  ].filter((id): id is string => Boolean(id));
  for (const id of new Set(catalogPictures)) {
    if (!usable(id)) {
      report('warning', say(`A world, theme or category uses "${id}", which is missing or still a draft.`, `Un monde, un thème ou une catégorie utilise « ${id} », absent ou encore à l'état de brouillon.`, `أحد العوالم أو السمات أو الفئات يستخدم "${id}"، وهو مفقود أو ما زال مسودة.`), 'resource', id);
    }
  }

  const packs: PackDraft[] = [
    {
      schema: 1,
      id: CORE_PACK_ID,
      type: 'core',
      name: say('Zero1 library', 'Bibliothèque Zero1', 'مكتبة زيرو ون'),
      description: say('The shared pictures, games and worlds of Zero1 Play.', 'Les images, jeux et mondes partagés de Zero1 Play.', 'صور زيرو ون بلاي وألعابه وعوالمه المشتركة.'),
      color: '#2563EB',
      cover: null,
      ageRange: [3, 12],
      languages: [...LANGS],
      printables: [],
      catalog,
      ...collect({
        resources: [...of('resource').map(({ item }) => item.id).filter((id) => inCore('resource', id)), ...catalogPictures],
        activities: [...activities.keys()].filter((id) => inCore('activity', id)),
        sequences: [...sequences.keys()].filter((id) => inCore('sequence', id)),
        missions: [...missions.keys()].filter((id) => inCore('mission', id)),
      }),
    },
  ];

  const themed = of<PackItem>('pack').sort((a, b) => a.data.order - b.data.order || a.item.id.localeCompare(b.item.id));
  for (const { item, data } of themed) {
    const wanted = [
      ...data.activityIds.filter((id) => !activities.has(id)),
      ...data.sequenceIds.filter((id) => !sequences.has(id)),
      ...data.missionIds.filter((id) => !missions.has(id)),
      ...data.resourceIds.filter((id) => !usable(id)),
    ];
    if (wanted.length > 0) {
      const names = wanted.slice(0, 5).join(', ');
      report('warning', perLang((lang) => ({ en: `The pack "${pickText(data.name, lang)}" lists unpublished items: ${names}.`, fr: `Le pack « ${pickText(data.name, lang)} » contient des éléments non publiés : ${names}.`, ar: `الحزمة "${pickText(data.name, lang)}" تضم عناصر غير منشورة: ${names}.` })[lang]), 'pack', item.id);
    }
    const content = collect({ resources: data.resourceIds, activities: data.activityIds, sequences: data.sequenceIds, missions: data.missionIds });
    if (content.resources.length + content.activities.length === 0) {
      report('error', perLang((lang) => ({ en: `The pack "${pickText(data.name, lang)}" is empty.`, fr: `Le pack « ${pickText(data.name, lang)} » est vide.`, ar: `الحزمة "${pickText(data.name, lang)}" فارغة.` })[lang]), 'pack', item.id);
      continue;
    }
    packs.push({
      schema: 1,
      id: item.id,
      type: 'themed',
      name: data.name,
      description: data.description,
      color: data.color,
      cover: (data.coverId && usable(data.coverId)?.image) || content.resources.find((resource) => resource.image)?.image || null,
      ageRange: data.ageRange,
      languages: data.languages,
      season: data.season,
      printables: content.activities.map((activity) => ({ id: `print:${activity.id}`, title: activity.title, activityId: activity.id })),
      catalog: null,
      ...content,
    });
  }

  return { packs, problems };
}
