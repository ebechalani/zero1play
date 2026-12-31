import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'my-first-shopping', world: 'life-city', template: 'go-shopping', ages: [5, 8], skills: ['money', 'addition-to-10'],
    title: text('My first shopping', 'Mes premières courses', 'أَوَّلُ مَرَّةٍ أَتَسَوَّق'),
    resources: ['apple', 'banana', 'bread', 'ice-cream', 'cookie', 'milk', 'balloon', 'ball', 'pencil', 'teddy-bear', 'kite', 'book', 'hat', 'umbrella', 'backpack'],
    // Toy money all the way, so that nothing but the numbers grows.
    preset: { levels: { 2: { money: 'play', max: 20, pieces: 8 }, 3: { money: 'play', max: 50, pieces: 10 } } },
  },
  {
    id: 'the-market-stall', world: 'life-city', template: 'go-shopping', level: 2, ages: [6, 10], skills: ['money', 'mental-maths'],
    title: text('The market stall', 'L’étal du marché', 'فِي السُّوق'),
    resources: ['cheese', 'honey', 'cake', 'pineapple', 'grapes', 'cherry', 'hat', 'shirt', 'socks', 'gloves', 'umbrella', 'lamp', 'cup', 'clock', 'drum', 'towel'],
    preset: { levels: { 3: { cents: false } } },
  },
  {
    id: 'at-the-till', world: 'life-city', template: 'give-the-change', ages: [7, 12], skills: ['money', 'mental-maths'],
    title: text('At the till', 'À la caisse', 'عِنْدَ صُنْدُوقِ الدَّفْع'),
    resources: ['book', 'ball', 'crayons', 'ruler', 'scissors', 'pencil', 'teddy-bear', 'kite', 'shirt', 'shoe', 'hat', 'cookie', 'milk', 'headphones', 'water-bottle'],
    preset: { levels: { 2: { money: 'dollar' }, 3: { money: 'dollar' } } },
  },
  {
    id: 'euros-and-cents', world: 'life-city', template: 'go-shopping', ages: [8, 12], skills: ['money', 'mental-maths'],
    title: text('Euros and cents', 'Euros et centimes', 'يُورُو وَسِنْتَات'),
    resources: ['ice-cream', 'bread', 'cheese', 'cookie', 'cake', 'honey', 'pencil', 'crayons', 'book', 'ball', 'guitar', 'camera', 'shoe', 'backpack', 'lamp', 'globe'],
    preset: { levels: { 1: { money: 'euro', cents: true, max: 5, pieces: 7 }, 2: { cents: true, max: 20 }, 3: { cents: true } } },
  },
  {
    id: 'a-full-purse', world: 'life-city', template: 'what-can-i-buy', ages: [7, 11], skills: ['money', 'compare-quantities', 'mental-maths'],
    title: text('A full purse', 'Un porte-monnaie bien rempli', 'مِحْفَظَةٌ مَلِيئَة'),
    resources: ['ball', 'kite', 'teddy-bear', 'drum', 'book', 'crayons', 'backpack', 'scissors', 'hat', 'shirt', 'socks', 'shoe', 'gloves', 'umbrella', 'apple', 'cookie'],
  },
];

export default games;
