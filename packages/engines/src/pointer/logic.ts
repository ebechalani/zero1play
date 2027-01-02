import type { ConfigIssue, EngineLogic, Idea, LocalizedText } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { allNamed, available, isPicture, text, tooFew } from '../kit/pictures.ts';
import { families, isCover, LEAST, MOST, OWN, planRounds, type PointerRound } from './plan.ts';

export const MODES = ['touch', 'wipe', 'tap', 'double', 'sides', 'zoom', 'both-hands'] as const;
export type Mode = (typeof MODES)[number];
export const BLANKETS = ['leaves', 'snow', 'bubbles', 'doors'] as const;
export type Blanket = (typeof BLANKETS)[number];

const zPointerConfig = z.object({
  mode: z.enum(MODES).default('touch'),
  items: zIds(),
  /** What lies over a hidden picture. */
  blanket: z.enum(BLANKETS).default('leaves'),
  levels: zLevels(
    {
      /** Friends, things or throws in a round, patches over a picture, and rounds. Null: whatever suits the game. */
      count: z.number().int().min(1).max(MOST.count).nullable(),
      patches: z.number().int().min(4).max(MOST.patches).nullable(),
      rounds: z.number().int().min(1).max(20).nullable(),
      /** Milliseconds that may lie between two hands. */
      within: z.number().int().min(100).max(1500),
    },
    {
      1: { count: null, patches: null, rounds: null, within: 700 },
      2: { count: null, patches: null, rounds: null, within: 400 },
      3: { count: null, patches: null, rounds: null, within: 200 },
    },
  ),
});
export type PointerConfig = z.output<typeof zPointerConfig>;
export type { PointerRound };

const INSTRUCTIONS: Record<Mode, LocalizedText> = {
  touch: text('Touch the friends. They want to play!', 'Touche les amis : ils veulent jouer !', 'لِنَلْمِسِ الْأَصْدِقَاءَ، فَهُمْ يُرِيدُونَ اللَّعِب!'),
  wipe: text('What is hiding? Wipe everything away!', 'Qu’est-ce qui se cache ? Balaie tout !', 'مَا الَّذِي يَخْتَبِئُ هُنَا؟ لِنَمْسَحْ كُلَّ شَيْء!'),
  tap: text('What is hiding? Click everything away!', 'Qu’est-ce qui se cache ? Clique partout !', 'مَا الَّذِي يَخْتَبِئُ هُنَا؟ لِنَنْقُرْ فَوْقَ كُلِّ قِطْعَة!'),
  double: text('Click twice, quickly: knock, knock!', 'Clique deux fois, très vite : toc, toc !', 'نَنْقُرُ مَرَّتَيْنِ بِسُرْعَة: طَقْ طَقْ!'),
  sides: text('Which basket? Press left or right.', 'Quel panier ? Appuie à gauche ou à droite.', 'أَيُّ سَلَّة؟ نَضْغَطُ يَسَارًا أَوْ يَمِينًا.'),
  zoom: text('Look closer. What is sparkling?', 'Regarde de plus près. Qu’est-ce qui brille ?', 'لِنَنْظُرْ عَنْ قُرْب. مَا الَّذِي يَلْمَع؟'),
  'both-hands': text('Press left and right together!', 'Appuie à gauche et à droite en même temps !', 'نَضْغَطُ الْيَسَارَ وَالْيَمِينَ مَعًا!'),
};

const UNUSED = text(
  'This way to play has no pictures. The chosen ones do not appear in the game.',
  'Cette façon de jouer se passe d’images. Celles que vous avez choisies n’apparaissent pas dans le jeu.',
  'هذه الطريقة في اللعب بلا صور، فلن تظهر الصور المختارة في اللعبة.',
);

const onlyOnce = (wanted: number, have: number) =>
  text(
    `A round should look for ${wanted} things, but there are only ${have} pictures, and nothing is looked for twice. Add more pictures.`,
    `Une manche devrait faire chercher ${wanted} objets, mais il n’y a que ${have} images, et rien n’est cherché deux fois. Ajoutez des images.`,
    `المطلوب البحث عن أشياء عددها ${wanted} في الجولة، لكن عدد الصور ${have} فقط، ولا يُبحث عن الشيء نفسه مرتين. أضف صورًا أخرى.`,
  );

export const pointer: EngineLogic<PointerConfig, PointerRound> = {
  id: 'pointer',
  version: '1.0.0',
  name: text('Touch and click', 'Touche et clique', 'لِنَلْمِسْ وَنَنْقُرْ'),
  description: text(
    'Children learn to use a finger, the mouse and both hands: touch, wipe, click, look closer.',
    'Les enfants apprennent à se servir du doigt, de la souris et des deux mains : toucher, balayer, cliquer, regarder de près.',
    'يتعلم الأطفال استعمال الإصبع والفأرة واليدين معًا: اللمس والمسح والنقر والتكبير.',
  ),
  schema: zPointerConfig,

  createConfig: ({ resources, catalog, preset }) => {
    const config = zPointerConfig.parse(startingConfig('pointer', catalog, preset));
    return config.mode === 'both-hands' ? config : { ...config, items: resources.filter(isPicture).slice(0, 60).map(({ id }) => id) };
  },
  instructions: ({ mode }) => INSTRUCTIONS[mode],
  resourceIds: ({ mode, items }) => (mode === 'both-hands' ? [] : items),

  slots: [
    {
      id: 'items',
      label: text('Pictures', 'Images', 'الصور'),
      help: text('Who children touch, uncover, sort or look for.', 'Ce que les enfants touchent, découvrent, trient ou cherchent.', 'ما يلمسه الأطفال أو يكشفونه أو يفرزونه أو يبحثون عنه.'),
      kinds: ['object', 'animal', 'character', 'shape', 'number', 'letter', 'flag', 'symbol'],
      min: 1,
      max: 60,
      get: (config) => config.items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode',
      type: 'choice',
      label: text('What children practise', 'Ce que les enfants exercent', 'ما يتدرب عليه الأطفال'),
      options: [
        { value: 'touch', label: text('Touching what moves', 'Toucher ce qui bouge', 'لمس ما يتحرك') },
        { value: 'wipe', label: text('Moving the pointer', 'Déplacer le pointeur', 'تحريك المؤشر') },
        { value: 'tap', label: text('One click', 'Un clic', 'نقرة واحدة') },
        { value: 'double', label: text('The double click', 'Le double clic', 'النقر المزدوج') },
        { value: 'sides', label: text('The left and the right button', 'Le bouton gauche et le bouton droit', 'الزر الأيسر والزر الأيمن') },
        { value: 'zoom', label: text('Looking closer', 'Agrandir l’image', 'تكبير الصورة') },
        { value: 'both-hands', label: text('Both hands together', 'Les deux mains ensemble', 'اليدان معًا') },
      ],
      get: (config) => config.mode,
      set: (config, value) => ({ ...config, mode: value as Mode }),
    },
    {
      id: 'blanket',
      type: 'choice',
      label: text('The picture hides under', 'L’image se cache sous', 'تختبئ الصورة تحت'),
      visible: ({ mode }) => isCover(mode),
      options: [
        { value: 'leaves', label: text('Leaves', 'Des feuilles', 'أوراق الشجر') },
        { value: 'snow', label: text('Snow', 'De la neige', 'الثلج') },
        { value: 'bubbles', label: text('Foam bubbles', 'Des bulles de mousse', 'فقاعات الرغوة') },
        { value: 'doors', label: text('Little doors', 'De petites portes', 'أبواب صغيرة') },
      ],
      get: (config) => config.blanket,
      set: (config, value) => ({ ...config, blanket: value as Blanket }),
    },
    {
      id: 'patches',
      type: 'number',
      level: true,
      label: text('Pieces that cover the picture', 'Morceaux qui cachent l’image', 'القطع التي تخفي الصورة'),
      visible: ({ mode }) => isCover(mode),
      min: 4,
      max: MOST.patches,
      get: ({ mode, levels }, level) => levels[level].patches ?? OWN[isCover(mode) ? mode : 'wipe'][level].count,
      set: (config, patches, level) => setLevel(config, level, { patches }),
    },
    {
      id: 'count',
      type: 'number',
      level: true,
      label: text('How many in each round', 'Combien par manche', 'العدد في كل جولة'),
      visible: ({ mode }) => !isCover(mode),
      min: 1,
      max: MOST.count,
      get: ({ mode, levels }, level) => levels[level].count ?? OWN[isCover(mode) ? 'touch' : mode][level].count,
      set: (config, count, level) => setLevel(config, level, { count }),
    },
    {
      id: 'within',
      type: 'number',
      level: true,
      label: text('Time between the two hands, in milliseconds', 'Temps entre les deux mains, en millisecondes', 'الوقت المسموح بين اليدين بالمللي ثانية'),
      visible: ({ mode }) => mode === 'both-hands',
      min: 100,
      max: 1500,
      step: 50,
      get: (config, level) => config.levels[level].within,
      set: (config, within, level) => setLevel(config, level, { within }),
    },
    {
      id: 'rounds',
      type: 'number',
      level: true,
      label: text('Rounds', 'Manches', 'الجولات'),
      min: 1,
      max: 12,
      get: ({ mode, levels }, level) => levels[level].rounds ?? OWN[mode][level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
  ],

  validate: ({ mode, items, levels }, ctx): ConfigIssue[] => {
    if (mode !== 'both-hands') {
      const have = available(items, ctx).length;
      const wanted = mode === 'zoom' ? Math.max(...Object.values(levels).map(({ count }) => count ?? 0)) : 0;
      return [...tooFew(items, ctx, LEAST[mode]), ...(have > 0 && wanted > have ? [{ level: 'warning' as const, slotId: 'items', message: onlyOnce(wanted, have) }] : [])];
    }
    return items.length > 0 ? [{ level: 'warning', slotId: 'items', message: UNUSED }] : [];
  },
  plan: planRounds,
  printable: () => false,
  // Whoever is stuck gets a hand that shows how to do it, as often as needed. There is no answer to give away.
  help: () => 'tips',

  suggest: ({ resources, catalog, lang }) => {
    const pictures = resources.filter(isPicture);
    const animals = allNamed(pictures, lang).filter(({ kind }) => kind === 'animal');
    const idea = (mode: Mode, templateId: string, items: typeof pictures, score: number, title: LocalizedText, reason: LocalizedText, preset = {}): Idea => ({
      id: `pointer:${mode}`, templateId, engineId: 'pointer', title, reason, score,
      config: pointer.createConfig({ resources: items, catalog, preset: { mode, ...preset } }) as unknown as Record<string, unknown>,
    });
    const ideas: Idea[] = [];
    if (animals.length > 2) {
      ideas.push(idea('touch', 'touch-the-animals', animals, 0.45, text('Hello, little friends', 'Bonjour, petits amis', 'مَرْحَبًا يَا أَصْدِقَاءَنَا الصِّغَار'), text('Animals that small children can touch.', 'Des animaux à toucher, pour les plus petits.', 'حيوانات يلمسها الصغار.')));
    }
    if (pictures.length > 2) {
      ideas.push(idea('wipe', 'wipe-it-clean', pictures, 0.4, text('What is hiding there?', 'Qu’est-ce qui se cache là ?', 'مَا الَّذِي يَخْتَبِئُ هُنَاك؟'), text('Every picture can hide.', 'Chaque image peut se cacher.', 'يمكن إخفاء كل صورة.')));
    }
    if (families(pictures).length > 1) {
      ideas.push(idea('sides', 'left-or-right-button', pictures, 0.35, text('Left or right?', 'À gauche ou à droite ?', 'يَسَارًا أَمْ يَمِينًا؟'), text('There are two groups to tell apart.', 'Il y a deux groupes à distinguer.', 'هناك مجموعتان يمكن التمييز بينهما.')));
    }
    return { ideas, missing: [] };
  },
};
