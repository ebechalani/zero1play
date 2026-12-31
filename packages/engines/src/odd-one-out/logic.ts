import { type EngineLogic, type LocalizedText, type PlanContext, type Resource, type SettingSpec } from '@zero1/core';
import { forLevel } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text } from '../kit/pictures.ts';
import { FACTS } from './facts.ts';
import { planFigures, RULES, type FigureRound, type Rule } from './figures.ts';
import { hasSound, planPictures, troubleWith, type PictureRound } from './pictures.ts';

const LEVELS = {
  1: { things: 4, rounds: 5, near: 'far', facts: ['category'], rules: ['shape', 'color', 'size', 'dots', 'turn'], isBusy: false },
  2: { things: 4, rounds: 6, near: 'far', facts: ['category', 'color', 'habitat', 'movement', 'food-group', 'travels', 'room'], rules: ['shape', 'color', 'size', 'dots', 'turn', 'stripes'], isBusy: true },
  3: {
    things: 5, rounds: 6, near: 'near', isBusy: true,
    facts: ['color', 'habitat', 'movement', 'covering', 'legs', 'food-group', 'taste', 'travels', 'wheels', 'room', 'season', 'living', 'made', 'power', 'sides'],
    rules: ['twin', 'symmetry', 'even', 'corners', 'mirror', 'ten'],
  },
} as const;

const zOddConfig = z.object({
  /** What the riddle is about: pictures, sounds, or our own figures. */
  by: z.enum(['kind', 'sound', 'rule']).default('kind'),
  /** With `others`: the ones that belong together. Without: a mix, in which the game finds groups itself. */
  items: zIds(),
  /** Strangers. One of them comes up in each round. */
  others: zIds(),
  levels: zLevels(
    {
      things: z.number().int().min(4).max(6),
      rounds: z.number().int().min(1).max(20),
      near: z.enum(['far', 'near']),
      facts: z.array(z.enum(FACTS)).max(FACTS.length),
      rules: z.array(z.enum(RULES)).max(RULES.length),
      /** Other things differ, too, and distract. */
      isBusy: z.boolean(),
    },
    { 1: { ...LEVELS[1], facts: [...LEVELS[1].facts], rules: [...LEVELS[1].rules] }, 2: { ...LEVELS[2], facts: [...LEVELS[2].facts], rules: [...LEVELS[2].rules] }, 3: { ...LEVELS[3], facts: [...LEVELS[3].facts], rules: [...LEVELS[3].rules] } },
  ),
});
export type OddConfig = z.output<typeof zOddConfig>;
export type OddRound = PictureRound | FigureRound;

const FACT_NAMES: Record<(typeof FACTS)[number], LocalizedText> = {
  category: text('Kind of thing', 'Sorte de chose', 'نوع الشيء'),
  color: text('Colour', 'Couleur', 'اللون'),
  habitat: text('Where animals live', 'Milieu de vie', 'مكان عيش الحيوان'),
  movement: text('How animals move', 'Déplacement des animaux', 'حركة الحيوان'),
  covering: text('Fur, feathers, scales', 'Poils, plumes, écailles', 'فرو أو ريش أو حراشف'),
  legs: text('Number of legs', 'Nombre de pattes', 'عدد الأرجل'),
  life: text('Domestic or wild', 'Domestique ou sauvage', 'أليف أو بري'),
  'food-group': text('Kind of food', 'Famille d’aliments', 'نوع الطعام'),
  taste: text('Taste', 'Goût', 'الطعم'),
  travels: text('Land, water, air, space', 'Terre, eau, air, espace', 'بر أو ماء أو جو أو فضاء'),
  wheels: text('Number of wheels', 'Nombre de roues', 'عدد العجلات'),
  room: text('Place at home or school', 'Place à la maison ou en classe', 'المكان في البيت أو الصف'),
  season: text('Winter or summer', 'Hiver ou été', 'شتاء أو صيف'),
  living: text('Alive or not', 'Vivant ou non', 'حي أو غير حي'),
  made: text('Natural or made by people', 'Naturel ou fabriqué', 'طبيعي أو من صنع الإنسان'),
  power: text('Electric or by hand', 'Électrique ou à la main', 'كهربائي أو يدوي'),
  sides: text('Number of sides', 'Nombre de côtés', 'عدد الأضلاع'),
};
const RULE_NAMES: Record<Rule, LocalizedText> = {
  shape: text('Shape', 'Forme', 'الشكل'),
  color: text('Colour', 'Couleur', 'اللون'),
  size: text('Size', 'Taille', 'الحجم'),
  dots: text('Number of dots', 'Nombre de points', 'عدد النقاط'),
  turn: text('Direction', 'Direction', 'الاتجاه'),
  stripes: text('Stripes', 'Rayures', 'الخطوط'),
  twin: text('Same shape inside as outside', 'Même forme dedans et dehors', 'الشكل نفسه في الداخل والخارج'),
  symmetry: text('Symmetrical wings', 'Ailes symétriques', 'أجنحة متناظرة'),
  even: text('Even or odd number of dots', 'Nombre pair ou impair de points', 'عدد نقاط زوجي أو فردي'),
  corners: text('As many dots as corners', 'Autant de points que de coins', 'نقاط بعدد الزوايا'),
  mirror: text('Turned or mirrored', 'Tourné ou en miroir', 'مدوّر أو معكوس كالمرآة'),
  ten: text('Dots that make ten', 'Points qui font dix', 'نقاط مجموعها عشرة'),
};

const isRule = (config: OddConfig) => config.by === 'rule';
const KINDS = ['object', 'animal', 'shape', 'number', 'letter', 'flag', 'symbol'] as const;
const several = <T extends string>(names: Record<T, LocalizedText>, order: readonly T[]) => order.map((value) => ({ value, label: names[value] }));

const settings: SettingSpec<OddConfig>[] = [
  {
    id: 'by', type: 'choice', label: text('The odd one is found by', 'L’intrus se reconnaît', 'يُكتشف المختلف من خلال'),
    options: [
      { value: 'kind', label: text('Looking at pictures', 'En regardant des images', 'النظر إلى الصور') },
      { value: 'sound', label: text('Listening to sounds', 'En écoutant des sons', 'الاستماع إلى الأصوات') },
      { value: 'rule', label: text('Comparing figures', 'En comparant des figures', 'مقارنة الأشكال') },
    ],
    get: (config) => config.by,
    set: (config, by) => ({ ...config, by: by as OddConfig['by'] }),
  },
  {
    id: 'things', type: 'number', level: true, min: 4, max: 6, label: text('How many are shown', 'Nombre d’éléments montrés', 'عدد العناصر المعروضة'),
    get: (config, level) => config.levels[level].things,
    set: (config, things, level) => setLevel(config, level, { things }),
  },
  {
    id: 'rounds', type: 'number', level: true, min: 1, max: 20, label: text('Rounds', 'Manches', 'الجولات'),
    get: (config, level) => config.levels[level].rounds,
    set: (config, rounds, level) => setLevel(config, level, { rounds }),
  },
  {
    id: 'near', type: 'choice', level: true, label: text('The odd one is', 'L’intrus est', 'المختلف هو'),
    visible: (config) => !isRule(config),
    options: [
      { value: 'far', label: text('Very different', 'Très différent', 'مختلف جدًا') },
      { value: 'near', label: text('Similar to the others', 'Proche des autres', 'قريب من البقية') },
    ],
    get: (config, level) => config.levels[level].near,
    set: (config, near, level) => setLevel(config, level, { near: near as 'far' | 'near' }),
  },
  {
    id: 'facts', type: 'multi', level: true, label: text('What the others share', 'Ce que les autres ont en commun', 'ما يجمع البقية'),
    help: text('Only used while no strangers are chosen.', 'Utilisé seulement quand aucun intrus n’est choisi.', 'يُستعمل فقط ما لم تُختر صور غريبة.'),
    visible: (config) => config.by === 'kind' && config.others.length === 0,
    options: several(FACT_NAMES, FACTS),
    get: (config, level) => config.levels[level].facts,
    set: (config, facts, level) => setLevel(config, level, { facts: facts as OddConfig['levels'][1]['facts'] }),
  },
  {
    id: 'rules', type: 'multi', level: true, label: text('Rules', 'Règles', 'القواعد'),
    visible: isRule,
    options: several(RULE_NAMES, RULES),
    get: (config, level) => config.levels[level].rules,
    set: (config, rules, level) => setLevel(config, level, { rules: rules as Rule[] }),
  },
  {
    id: 'isBusy', type: 'toggle', level: true, label: text('Other things differ, too', 'D’autres détails changent aussi', 'تختلف تفاصيل أخرى أيضًا'),
    help: text('They distract, and children look for the real rule.', 'Ils détournent l’attention : il faut trouver la vraie règle.', 'تشتت الانتباه، فيبحث الأطفال عن القاعدة الحقيقية.'),
    visible: isRule,
    get: (config, level) => config.levels[level].isBusy,
    set: (config, isBusy, level) => setLevel(config, level, { isBusy }),
  },
];

const MESSAGES = {
  'too-few': text(
    'Add at least two pictures that have something in common, and one that does not belong.',
    'Ajoutez au moins deux images qui ont un point commun et une qui n’en fait pas partie.',
    'أضف صورتين على الأقل بينهما شيء مشترك، وصورة لا تنتمي إليهما.',
  ),
  'too-quiet': text(
    'Add at least two things of one kind and one of another that all have a sound.',
    'Ajoutez au moins deux choses d’une même sorte et une autre différente, toutes avec un son.',
    'أضف شيئين على الأقل من النوع نفسه وشيئًا من نوع آخر، على أن يكون لها كلها صوت.',
  ),
  'other-facts': text(
    'These pictures do not differ in what you chose, so the game compares something else.',
    'Ces images ne se distinguent pas par ce que vous avez choisi : le jeu compare autre chose.',
    'لا تختلف هذه الصور في ما اخترته، لذلك تقارن اللعبة شيئًا آخر.',
  ),
  unfair: text(
    'Another picture may stand out as well. Choose pictures that have more in common.',
    'Une autre image peut aussi passer pour l’intrus. Choisissez des images plus proches entre elles.',
    'قد تبدو صورة أخرى مختلفة أيضًا. اختر صورًا بينها شبه أكبر.',
  ),
};

/** Facts by which these pictures make a game, the one with the most pictures first. */
function factsIn(pictures: readonly Resource[]) {
  return FACTS.flatMap((fact) => {
    const values = pictures.flatMap((picture) => (fact === 'category' ? picture.category : (picture.attributes[fact] ?? [])));
    const largest = Math.max(0, ...[...new Set(values)].map((value) => values.filter((other) => other === value).length));
    return largest >= 3 && largest < values.length ? [{ fact, share: values.length / pictures.length }] : [];
  }).sort((a, b) => b.share - a.share);
}

export const oddOneOut: EngineLogic<OddConfig, OddRound> = {
  id: 'odd-one-out',
  version: '1.0.0',
  name: text('Odd one out', 'Trouve l’intrus', 'مَا الْمُخْتَلِف؟'),
  description: text('Find the one that does not belong with the others.', 'Trouver celui qui ne va pas avec les autres.', 'إيجاد ما لا ينتمي إلى المجموعة.'),
  schema: zOddConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zOddConfig.parse({ ...startingConfig('odd-one-out', catalog, preset), items: preset?.by === 'rule' ? [] : resources.filter(isPicture).map(({ id }) => id) }),
  instructions: ({ by }, difficulty) => {
    if (by === 'sound') return text('Listen. Which one does not belong?', 'Écoute bien. Où est l’intrus ?', 'نَسْتَمِعُ جَيِّدًا. مَا الَّذِي لَا يَنْتَمِي إِلَى الْبَقِيَّة؟');
    if (by === 'kind') return text('One of them does not belong. Which one?', 'Il y a un intrus. Où est-il ?', 'وَاحِدٌ مِنْهَا لَا يَنْتَمِي إِلَى الْبَقِيَّة. مَا هُوَ؟');
    if (difficulty === 3) return text('The others share a secret. Which one does not fit?', 'Les autres ont un secret en commun. Où est l’intrus ?', 'لِلْبَقِيَّةِ سِرٌّ مُشْتَرَك. أَيُّهَا لَا يُشْبِهُهَا؟');
    return text('One is different. Which one?', 'L’un d’eux est différent. Lequel ?', 'وَاحِدٌ مِنْهَا مُخْتَلِف. مَا هُوَ؟');
  },
  resourceIds: ({ by, items, others }) => (by === 'rule' ? [] : [...new Set([...items, ...others])]),

  slots: [
    {
      id: 'items', kinds: [...KINDS], min: 3, max: 80,
      label: text('Pictures', 'Images', 'الصور'),
      help: text(
        'Mix several groups and the game finds the odd one itself. Or choose only pictures that belong together, and add strangers below.',
        'Mélangez plusieurs groupes et le jeu trouve lui-même l’intrus. Ou choisissez des images qui vont ensemble et ajoutez des intrus plus bas.',
        'امزج عدة مجموعات فتجد اللعبة المختلف بنفسها، أو اختر صورًا من مجموعة واحدة وأضف صورًا غريبة في الأسفل.',
      ),
      needs: (config) => (isRule(config) ? null : config.others.length > 0 ? 2 : 3),
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
    {
      id: 'others', kinds: [...KINDS], min: 0, max: 40,
      label: text('Strangers', 'Intrus', 'صور غريبة'),
      help: text('One of them comes up in each round. You can leave this empty.', 'L’un d’eux apparaît à chaque manche. Ce champ peut rester vide.', 'تظهر واحدة منها في كل جولة. يمكنك ترك هذا المكان فارغًا.'),
      needs: (config) => (isRule(config) ? null : 0),
      get: (config) => config.others,
      set: (config, others) => ({ ...config, others }),
    },
  ],
  settings,

  validate: (config, ctx) => {
    if (isRule(config)) return [];
    const trouble = troubleWith(config, ctx);
    if (trouble === 'none') return [];
    if (trouble === 'too-few') return [{ level: 'error', slotId: 'items', message: MESSAGES[config.by === 'sound' ? 'too-quiet' : 'too-few'] }];
    return [{ level: 'warning', slotId: 'items', message: MESSAGES[trouble] }];
  },
  plan: (config, ctx: PlanContext) => {
    if (!isRule(config)) return planPictures(config, ctx);
    const level = forLevel(config.levels, ctx.difficulty);
    const rules = level.rules.length > 0 ? level.rules : LEVELS[ctx.difficulty].rules;
    return planFigures(ctx.rng, rules, { rounds: ctx.rules.rounds ?? level.rounds, count: level.things, isBusy: level.isBusy });
  },

  suggest: ({ resources, catalog }) => {
    const pictures = available(resources.map(({ id }) => id), { resource: (id) => resources.find((resource) => resource.id === id) }).filter(isPicture);
    const idea = (id: string, title: LocalizedText, reason: LocalizedText, preset: Record<string, unknown>, score: number) => ({
      id: `odd-one-out:${id}`, templateId: 'odd-one-out', engineId: 'odd-one-out' as const, title, reason, score,
      config: oddOneOut.createConfig({ resources: pictures, catalog, preset }) as unknown as Record<string, unknown>,
    });
    const ideas = factsIn(pictures).slice(0, 3).map(({ fact, share }) => {
      const attribute = catalog.attributes.find(({ id }) => id === fact);
      const { name } = oddOneOut;
      const title = attribute ? text(`${name.en}: ${attribute.name.en ?? ''}`, `${name.fr} : ${attribute.name.fr ?? ''}`, `${name.ar} ${attribute.name.ar ?? ''}`) : name;
      const label = FACT_NAMES[fact];
      const reason = text(`Some share: ${label.en}.`, `Point commun : ${label.fr}.`, `القاسم المشترك: ${label.ar}.`);
      return idea(fact, title, reason, { levels: { 1: { facts: [fact] }, 2: { facts: [fact] }, 3: { facts: [fact] } } }, 0.45 + 0.3 * share);
    });
    const loud = pictures.filter(hasSound);
    if (factsIn(loud).some(({ fact }) => fact === 'category')) {
      ideas.push(idea('sound', text('Which sound does not belong?', 'Quel son est l’intrus ?', 'أَيُّ صَوْتٍ لَا يَنْتَمِي إِلَى الْبَقِيَّة؟'), text('These pictures have sounds.', 'Ces images ont un son.', 'لهذه الصور أصوات.'), { by: 'sound' }, 0.6));
    }
    return { ideas, missing: [] };
  },
};
