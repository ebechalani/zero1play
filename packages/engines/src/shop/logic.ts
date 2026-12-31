import { forLevel, type EngineLogic, type Resource } from '@zero1/core';
import { z } from 'zod';
import { setLevel, startingConfig, zIds, zLevels } from '../kit/config.ts';
import { available, isPicture, text, tooFew } from '../kit/pictures.ts';
import { hasCents, MONEY, type Money } from './money.ts';
import { planShop, type ShopRound } from './rounds.ts';
import { MOST_PIECES } from './ways.ts';

export type { LayRound, PickRound, ShopRound } from './rounds.ts';

const TASKS = ['one', 'total', 'spend'] as const;
type Task = (typeof TASKS)[number];

const zShopConfig = z.object({
  /** The goods of the shop. */
  items: zIds(60),
  mode: z.enum(['pay', 'change', 'basket']).default('pay'),
  levels: zLevels(
    {
      money: z.enum(MONEY),
      cents: z.boolean(),
      /** The largest amount: so many coins of one, euros or dollars, or so many thousand pounds. */
      max: z.number().int().min(5).max(100),
      rounds: z.number().int().min(1).max(20),
      /** How many coins and notes lie in the purse. */
      pieces: z.number().int().min(5).max(MOST_PIECES),
      /** Shows the sum so far. Without it, children ring the bell when they think that it is right. */
      hasSum: z.boolean(),
      /** An extra star for as few coins as possible. */
      few: z.boolean(),
      /** Things on the shelf when somebody has to choose. */
      goods: z.number().int().min(3).max(6),
      /** What there is to find out with a purse. */
      tasks: z.array(z.enum(TASKS)).min(1).max(TASKS.length).transform((tasks) => TASKS.filter((task) => tasks.includes(task))),
    },
    {
      1: { money: 'play', cents: false, max: 10, rounds: 5, pieces: 7, hasSum: true, few: false, goods: 3, tasks: ['one', 'total'] },
      2: { money: 'euro', cents: false, max: 50, rounds: 5, pieces: 9, hasSum: true, few: false, goods: 4, tasks: ['one', 'total', 'spend'] },
      3: { money: 'euro', cents: true, max: 100, rounds: 5, pieces: 11, hasSum: false, few: true, goods: 5, tasks: ['total', 'spend'] },
    },
  ),
});
export type ShopConfig = z.output<typeof zShopConfig>;
export type LevelSettings = ShopConfig['levels'][1];

/** Enough things for a shelf without gaps. */
const fewest = ({ mode, levels }: ShopConfig) => (mode === 'basket' ? Math.max(...([1, 2, 3] as const).map((n) => levels[n].goods)) : 1);
const isGood = (resource: Resource) => isPicture(resource) && ['object', 'symbol'].includes(resource.kind);
const isBasket = ({ mode }: ShopConfig) => mode === 'basket';

export const shop: EngineLogic<ShopConfig, ShopRound> = {
  id: 'shop',
  version: '1.0.0',
  name: text('The shop', 'Le magasin', 'الدُّكَّان'),
  description: text(
    'Pay with coins and notes, give change, and find out what the money in the purse can buy.',
    'Payer avec des pièces et des billets, rendre la monnaie et trouver ce que l’argent du porte-monnaie permet d’acheter.',
    'الدفع بالقطع والأوراق النقدية، وإعادة الباقي، ومعرفة ما يمكن شراؤه بما في المحفظة.',
  ),
  schema: zShopConfig,

  createConfig: ({ resources, catalog, preset }) => {
    const goods = resources.filter(isGood);
    // Somebody may want to open a shop for animals. Then animals are what it sells.
    return zShopConfig.parse({ ...startingConfig('shop', catalog, preset), items: (goods.length > 0 ? goods : resources.filter(isPicture)).slice(0, 60).map(({ id }) => id) });
  },
  instructions: ({ mode, levels }, difficulty) => {
    const { hasSum } = forLevel(levels, difficulty);
    // The question itself changes from round to round. It stands on the counter and is said there.
    if (mode === 'basket') return text('Let’s go shopping! Look at the prices.', 'On fait les courses ! Regarde bien les prix.', 'هَيَّا نَتَسَوَّق! لِنَنْظُرْ إِلَى الْأَسْعَار.');
    if (mode === 'change') {
      return hasSum
        ? text('Our friend has paid too much. Give back the change.', 'Notre ami a donné trop d’argent. Rends-lui la monnaie.', 'دَفَعَ صَدِيقُنَا أَكْثَرَ مِنَ الثَّمَن. نُعِيدُ إِلَيْهِ الْبَاقِي.')
        : text('How much change does our friend get? Then ring the bell.', 'Quelle monnaie faut-il rendre ? Ensuite, sonne la cloche.', 'كَمِ الْبَاقِي لِصَدِيقِنَا؟ نَضَعُهُ ثُمَّ نَدُقُّ الْجَرَس.');
    }
    return hasSum
      ? text('How much is it? Put the money on the tray.', 'Combien ça coûte ? Mets l’argent sur le plateau.', 'كَمِ الثَّمَن؟ نَضَعُ النُّقُودَ عَلَى الصِّينِيَّة.')
      : text('Pay the exact price, then ring the bell.', 'Paie le prix exact, puis sonne la cloche.', 'نَدْفَعُ الثَّمَنَ تَمَامًا، ثُمَّ نَدُقُّ الْجَرَس.');
  },
  resourceIds: ({ items }) => items,

  slots: [
    {
      id: 'items',
      label: text('Goods in the shop', 'Articles du magasin', 'بضائع الدكان'),
      help: text('Fruit, toys, things for school, clothes: whatever somebody could buy.', 'Des fruits, des jouets, des fournitures, des vêtements : tout ce qui s’achète.', 'فواكه وألعاب ولوازم مدرسية وملابس: كل ما يمكن شراؤه.'),
      kinds: ['object', 'symbol', 'animal'],
      min: 1,
      max: 60,
      get: ({ items }) => items,
      set: (config, items) => ({ ...config, items }),
    },
  ],
  settings: [
    {
      id: 'mode', type: 'choice',
      label: text('What children do', 'Ce que font les enfants', 'ما يفعله الأطفال'),
      options: [
        { value: 'pay', label: text('Pay the price', 'Payer le prix', 'دفع الثمن') },
        { value: 'change', label: text('Give change', 'Rendre la monnaie', 'إعادة الباقي') },
        { value: 'basket', label: text('Find out what the money can buy', 'Trouver ce que l’on peut acheter', 'معرفة ما يمكن شراؤه') },
      ],
      get: ({ mode }) => mode,
      set: (config, value) => ({ ...config, mode: value as ShopConfig['mode'] }),
    },
    {
      id: 'money', type: 'choice', level: true,
      label: text('Money', 'Monnaie', 'العملة'),
      options: [
        { value: 'play', label: text('Play money: 1, 2, 5, 10, 20, 50', 'Monnaie de jeu : 1, 2, 5, 10, 20, 50', 'نقود للعب: 1، 2، 5، 10، 20، 50') },
        { value: 'euro', label: text('Euros', 'Euros', 'اليورو') },
        { value: 'dollar', label: text('Dollars', 'Dollars', 'الدولار') },
        { value: 'lira', label: text('Lebanese pounds, in thousands', 'Livres libanaises, en milliers', 'الليرة اللبنانية، بالآلاف') },
      ],
      get: (config, level) => config.levels[level].money,
      set: (config, value, level) => setLevel(config, level, { money: value as Money }),
    },
    {
      id: 'cents', type: 'toggle', level: true,
      label: text('Prices with cents', 'Prix avec des centimes', 'أسعار بالسنتات'),
      visible: ({ levels }) => ([1, 2, 3] as const).some((n) => hasCents(levels[n].money)),
      get: (config, level) => config.levels[level].cents,
      set: (config, cents, level) => setLevel(config, level, { cents }),
    },
    {
      id: 'max', type: 'number', level: true, min: 5, max: 100, step: 5,
      label: text('Largest amount', 'Montant le plus élevé', 'أكبر مبلغ'),
      help: text('In Lebanese pounds these are thousands.', 'En livres libanaises, ce sont des milliers.', 'بالليرة اللبنانية تُحسب بالآلاف.'),
      get: (config, level) => config.levels[level].max,
      set: (config, max, level) => setLevel(config, level, { max }),
    },
    {
      id: 'sum', type: 'toggle', level: true,
      label: text('Show the sum so far', 'Afficher la somme en cours', 'إظهار المجموع أثناء اللعب'),
      help: text('Without it, children add up themselves and ring the bell when they are ready.', 'Sinon, les enfants calculent eux-mêmes et sonnent la cloche quand ils sont prêts.', 'من دونه يحسب الأطفال بأنفسهم ويدقون الجرس عند الانتهاء.'),
      get: (config, level) => config.levels[level].hasSum,
      set: (config, hasSum, level) => setLevel(config, level, { hasSum }),
    },
    {
      id: 'tasks', type: 'multi', level: true, visible: isBasket,
      label: text('Questions', 'Questions', 'الأسئلة'),
      options: [
        { value: 'one', label: text('What is cheap enough?', 'Qu’est-ce qui est assez bon marché ?', 'ما الذي يكفي المال لشرائه؟') },
        { value: 'total', label: text('What do they cost together?', 'Combien coûtent-ils ensemble ?', 'كم ثمنها معًا؟') },
        { value: 'spend', label: text('Spend all the money', 'Dépenser tout l’argent', 'إنفاق كل المال') },
      ],
      get: (config, level) => config.levels[level].tasks,
      set: (config, tasks, level) => setLevel(config, level, { tasks: tasks as Task[] }),
    },
    {
      id: 'rounds', type: 'number', level: true, min: 1, max: 20,
      label: text('Rounds', 'Manches', 'الجولات'),
      get: (config, level) => config.levels[level].rounds,
      set: (config, rounds, level) => setLevel(config, level, { rounds }),
    },
    {
      id: 'few', type: 'toggle', level: true, advanced: true, visible: (config) => !isBasket(config),
      label: text('A star for few coins', 'Une étoile pour peu de pièces', 'نجمة لأقل عدد من القطع'),
      help: text('Any exact amount is right. The star is for those who need as few coins and notes as possible.', 'Tout montant exact est juste. L’étoile récompense le plus petit nombre de pièces et de billets.', 'كل مبلغ صحيح مقبول، والنجمة لمن يستعمل أقل عدد من القطع والأوراق.'),
      get: (config, level) => config.levels[level].few,
      set: (config, few, level) => setLevel(config, level, { few }),
    },
    {
      id: 'pieces', type: 'number', level: true, advanced: true, min: 5, max: MOST_PIECES, visible: ({ mode }) => mode === 'pay',
      label: text('Coins and notes in the purse', 'Pièces et billets dans le porte-monnaie', 'القطع والأوراق في المحفظة'),
      get: (config, level) => config.levels[level].pieces,
      set: (config, pieces, level) => setLevel(config, level, { pieces }),
    },
    {
      id: 'goods', type: 'number', level: true, advanced: true, min: 3, max: 6, visible: isBasket,
      label: text('Things on the shelf', 'Articles sur l’étagère', 'الأشياء على الرف'),
      get: (config, level) => config.levels[level].goods,
      set: (config, goods, level) => setLevel(config, level, { goods }),
    },
  ],

  validate: (config, ctx) => tooFew(config.items, ctx, fewest(config)),
  plan: (config, ctx) => {
    const goods = available(config.items, ctx);
    return goods.length < fewest(config) ? [] : planShop(config.mode, forLevel(config.levels, ctx.difficulty), goods, ctx);
  },

  suggest: ({ resources, catalog }) => {
    const goods = resources.filter(isGood);
    if (goods.length === 0) return { ideas: [], missing: [] };
    const config = (mode: ShopConfig['mode']) => shop.createConfig({ resources: goods, catalog, preset: { mode } }) as unknown as Record<string, unknown>;
    const reason = text('All of this could be sold in a shop.', 'Tout cela pourrait se vendre dans un magasin.', 'كل هذا يمكن أن يُباع في دكان.');
    const ideas = [
      { id: 'shop:pay', templateId: 'go-shopping', engineId: 'shop' as const, title: text('Going shopping', 'On fait les courses', 'هَيَّا نَتَسَوَّق'), reason, config: config('pay'), score: 0.5 },
      { id: 'shop:change', templateId: 'give-the-change', engineId: 'shop' as const, title: text('Giving change', 'Rendre la monnaie', 'نُعِيدُ الْبَاقِي'), reason, config: config('change'), score: 0.35 },
    ];
    const basket = config('basket');
    if (goods.length >= fewest(basket as unknown as ShopConfig)) {
      ideas.push({ id: 'shop:basket', templateId: 'what-can-i-buy', engineId: 'shop', title: text('What can we buy?', 'Que peut-on acheter ?', 'مَاذَا نَشْتَرِي؟'), reason, config: basket, score: 0.4 });
    }
    return { ideas, missing: [] };
  },
  // Any thing can have a price, so a theme may change the goods.
  retheme: (config, objectIds) => (objectIds.length >= fewest(config) ? { ...config, items: objectIds.slice(0, 60) } : null),
};
