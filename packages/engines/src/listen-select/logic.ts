import { forLevel, pickText, type ConfigIssue, type EngineLogic, type Lang, type PlanContext, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, clamp, distractors, isPicture, missingNames, nameIssues, nameKey, targetsFor, text, tooFew, uniqueByName } from '../kit/pictures.ts';

export const zListenConfig = z.object({
  items: zIds(),
  /** What the child hears: the name of a picture, or the sound the thing makes. */
  prompt: z.enum(['name', 'sound']).default('name'),
  /** Also show the word, for children who learn to read. */
  showWord: z.boolean().default(false),
  levels: zLevels(
    { choices: z.number().int().min(2).max(9), rounds: z.number().int().min(1).max(20) },
    { 1: { choices: 3, rounds: 5 }, 2: { choices: 4, rounds: 6 }, 3: { choices: 6, rounds: 8 } },
  ),
});
export type ListenConfig = z.output<typeof zListenConfig>;

export interface ListenRound {
  targetId: string;
  choiceIds: string[];
  prompt: ListenConfig['prompt'];
  showWord: boolean;
}

const hasSound = (resource: Resource) => resource.sounds.length > 0;
const usable = (config: ListenConfig, ctx: Pick<PlanContext, 'resource' | 'lang'>) => {
  const pictures = available(config.items, ctx);
  return uniqueByName(config.prompt === 'sound' ? pictures.filter(hasSound) : allNamed(pictures, ctx.lang), ctx.lang);
};

/** Whether what is heard for one of them also fits the other: a fire truck is a truck, too. Nobody can choose between two right answers. */
function soundsLike(a: Resource, b: Resource, prompt: ListenConfig['prompt'], lang: Lang): boolean {
  if (prompt === 'sound' && a.sounds.some(({ hash }) => b.sounds.some((sound) => sound.hash === hash))) return true;
  // A sound that cannot be played is replaced by the name, so names count in both games.
  const [one, other] = [a, b].map((resource) => nameKey(resource, lang).split(/\s+/));
  return one.every((word) => other.includes(word)) || other.every((word) => one.includes(word));
}

/** For a picture in a game with sounds. */
const noSound = ({ id, name }: Resource): ConfigIssue => ({
  level: 'warning',
  slotId: 'items',
  resourceId: id,
  message: text(`"${pickText(name, 'en')}" makes no sound and is left out.`, `L’image « ${pickText(name, 'fr')} » n’a pas de son et ne sera pas utilisée.`, `الصورة "${pickText(name, 'ar')}" بلا صوت، لذلك لا تظهر في اللعبة.`),
});

export const listenSelect: EngineLogic<ListenConfig, ListenRound> = {
  id: 'listen-select',
  version: '1.0.0',
  name: text('Listen and choose', 'Écouter et choisir', 'لِنَسْتَمِعْ وَنَخْتَرْ'),
  description: text('Hear a word or a sound and touch the right picture.', 'Écouter un mot ou un bruit et toucher la bonne image.', 'استمع إلى كلمة أو صوت والمس الصورة الصحيحة.'),
  schema: zListenConfig,

  createConfig: ({ resources, catalog, preset }) =>
    zListenConfig.parse({ ...startingConfig('listen-select', catalog, preset), items: resources.filter(isPicture).map((resource) => resource.id) }),
  instructions: ({ prompt }) =>
    prompt === 'sound'
      ? text('Listen. What makes this sound?', 'Écoute. Qu’est-ce qui fait ce bruit ?', 'نَسْتَمِعُ: مَا الَّذِي يُصْدِرُ هٰذَا الصَّوْت؟')
      : text('Listen, then touch the right picture.', 'Écoute, puis touche la bonne image.', 'نَسْتَمِعُ، ثُمَّ نَلْمِسُ الصُّورَةَ الصَّحِيحَة.'),
  resourceIds: (config) => config.items,

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('One of them is called in each round.', 'À chaque manche, l’une d’elles est demandée.', 'يُسمع اسم إحداها أو صوتها في كل جولة.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 2,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'prompt',
      type: 'choice',
      label: text('The child hears', "L'enfant entend", 'ما يسمعه الطفل'),
      options: [
        { value: 'name', label: text('The name', 'Le nom', 'الاسم') },
        { value: 'sound', label: text('The sound it makes', 'Le bruit', 'الصوت الذي يصدره') },
      ],
      get: (config) => config.prompt,
      set: (config, value) => ({ ...config, prompt: value as ListenConfig['prompt'] }),
    },
    {
      id: 'choices',
      type: 'number',
      level: true,
      label: text('Pictures to choose from', 'Images proposées', 'عدد الصور المعروضة'),
      min: 2,
      max: 9,
      get: (config, level) => config.levels[level].choices,
      set: (config, choices, level) => setLevel(config, level, { choices }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 20,
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'showWord',
      type: 'toggle',
      label: text('Also show the word', 'Afficher aussi le mot', 'إظهار الكلمة أيضًا'),
      visible: (config) => config.prompt === 'name',
      get: (config) => config.showWord,
      set: (config, showWord) => ({ ...config, showWord }),
    },
  ],

  validate: (config, ctx) => {
    if (config.prompt === 'name') return [...tooFew(config.items, ctx, 2), ...nameIssues(config.items, ctx)];
    const silent = available(config.items, ctx).filter((resource) => !hasSound(resource));
    const loud = available(config.items, ctx).length - silent.length;
    return [
      ...tooFew(config.items, ctx, 2),
      ...silent.map(noSound),
      ...(loud < 2
        ? [{ level: 'error' as const, slotId: 'items', message: text('This game needs at least two pictures with a sound.', 'Ce jeu demande au moins deux images avec un son.', 'تحتاج هذه اللعبة إلى صورتين على الأقل لهما صوت.') }]
        : []),
    ];
  },
  plan: (config, ctx) => {
    const { rng, rules, difficulty, lang } = ctx;
    const pictures = usable(config, ctx);
    if (pictures.length < 2) return [];
    const level = forLevel(config.levels, difficulty);
    const choices = clamp(level.choices, 2, pictures.length);
    return targetsFor(rng, pictures, rules.rounds ?? level.rounds, rules.shuffle).map((target) => {
      const others = pictures.filter((picture) => !soundsLike(picture, target, config.prompt, lang));
      return {
        targetId: target.id,
        choiceIds: rng.shuffle([target, ...distractors(rng, target, others.length > 0 ? others : pictures, choices - 1, { lang, similar: difficulty > 1 })]).map((resource) => resource.id),
        prompt: config.prompt,
        showWord: config.showWord,
      };
    });
  },

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const named = allNamed(pictures, lang);
    const loud = pictures.filter(hasSound);
    const config = (items: Resource[], prompt: ListenConfig['prompt']) => listenSelect.createConfig({ resources: items, catalog, preset: { prompt } }) as unknown as Record<string, unknown>;
    return {
      ideas: [
        ...(named.length >= 3
          ? [{
              id: 'listen-select:name', templateId: 'listen-pick', engineId: 'listen-select' as const,
              title: text('Listen and find', 'Écoute et trouve', 'لِنَسْتَمِعْ وَنَبْحَثْ'),
              reason: text('The names can be spoken.', 'Les noms peuvent être lus à voix haute.', 'يمكن نطق الأسماء.'),
              config: config(named, 'name'), score: 0.85,
            }]
          : []),
        ...(loud.length >= 3
          ? [{
              id: 'listen-select:sound', templateId: 'sounds-pick', engineId: 'listen-select' as const,
              title: text('What makes this sound?', 'Qu’est-ce qui fait ce bruit ?', 'مَا الَّذِي يُصْدِرُ هٰذَا الصَّوْت؟'),
              reason: text(`${loud.length} pictures have a sound.`, `${loud.length} images ont un son.`, `${loud.length} من الصور لها صوت.`),
              config: config(loud, 'sound'), score: 0.75,
            }]
          : []),
      ],
      missing: missingNames(pictures, text('Listen and choose', 'Écouter et choisir', 'لنستمع ونختر')),
    };
  },
};
