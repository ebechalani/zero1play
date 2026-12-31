import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'go-shopping', engineId: 'shop', group: 'math', preset: { mode: 'pay' },
    name: text('Going shopping', 'On fait les courses', 'هَيَّا نَتَسَوَّق'),
    description: text(
      'Children pay a price with coins and notes. Choose toy money, euros, dollars or Lebanese pounds, with or without cents.',
      'Les enfants paient un prix avec des pièces et des billets. Vous choisissez la monnaie de jeu, l’euro, le dollar ou la livre libanaise, avec ou sans centimes.',
      'يدفع الأطفال الثمن بقطع وأوراق نقدية. يمكن اختيار نقود للعب أو اليورو أو الدولار أو الليرة اللبنانية، مع سنتات أو من دونها.',
    ),
  },
  {
    id: 'give-the-change', engineId: 'shop', group: 'math', preset: { mode: 'change' },
    name: text('Giving change', 'Rendre la monnaie', 'نُعِيدُ الْبَاقِي'),
    description: text(
      'A friend pays with a larger coin or note. Children count on from the price and give back the change.',
      'Un ami paie avec une pièce ou un billet plus grand. Les enfants comptent à partir du prix et rendent la monnaie.',
      'يدفع صديق بقطعة أو ورقة أكبر من الثمن، فيعد الأطفال من الثمن صعودًا ويعيدون الباقي.',
    ),
  },
  {
    id: 'what-can-i-buy', engineId: 'shop', group: 'math', preset: { mode: 'basket' },
    name: text('What can we buy?', 'Que peut-on acheter ?', 'مَاذَا نَشْتَرِي؟'),
    description: text(
      'Children compare prices with what is in the purse, add prices, and look for things that cost exactly all the money.',
      'Les enfants comparent les prix au contenu du porte-monnaie, additionnent des prix et cherchent des articles qui coûtent exactement tout l’argent.',
      'يقارن الأطفال الأسعار بما في المحفظة، ويجمعون الأسعار، ويبحثون عن أشياء يساوي ثمنها كل المال تمامًا.',
    ),
  },
];

export default templates;
