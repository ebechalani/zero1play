// The shelves of the library, in the order they are shown. Names also end up in titles
// ("Memory cards: Farm animals") and are what Zero1 Magic looks for when a teacher
// writes "jeux sur les animaux de la ferme", so they use the words teachers use. Like all
// names in the library, the Arabic ones end the way they are spoken when they stand alone.
import { text } from '../text.ts';
import type { CategorySeed } from './types.ts';

const categories: Omit<CategorySeed, 'order'>[] = [
  { id: 'fruits', name: text('Fruit', 'Fruits', 'فَوَاكِه'), color: '#FF6B6B', coverId: 'apple' },
  { id: 'vegetables', name: text('Vegetables', 'Légumes', 'خُضَار'), color: '#5CC45A', coverId: 'carrot' },
  { id: 'food', name: text('Food', 'Aliments', 'طَعَام'), color: '#FF9640', coverId: 'bread' },
  {
    id: 'animals', name: text('Animals', 'Animaux', 'حَيَوَانَات'), color: '#FBBF24', coverId: 'lion',
    subcategories: [
      { id: 'pets', name: text('Pets', 'Animaux de compagnie', 'حَيَوَانَاتٌ أَلِيفَة') },
      { id: 'farm', name: text('Farm animals', 'Animaux de la ferme', 'حَيَوَانَاتُ الْمَزْرَعَة') },
      { id: 'wild', name: text('Wild animals', 'Animaux sauvages', 'حَيَوَانَاتٌ بَرِّيَّة') },
      { id: 'sea', name: text('Sea animals', 'Animaux de la mer', 'حَيَوَانَاتُ الْبَحْر') },
      { id: 'insects', name: text('Insects', 'Insectes', 'حَشَرَات') },
      { id: 'birds', name: text('Birds', 'Oiseaux', 'طُيُور') },
      { id: 'small', name: text('Small animals', 'Petits animaux', 'حَيَوَانَاتٌ صَغِيرَة') },
    ],
  },
  { id: 'transport', name: text('Vehicles', 'Transports', 'وَسَائِلُ النَّقْل'), color: '#2563EB', coverId: 'bus' },
  { id: 'school', name: text('School', 'École', 'الْمَدْرَسَة'), color: '#E0455A', coverId: 'backpack' },
  { id: 'toys', name: text('Toys', 'Jouets', 'أَلْعَاب'), color: '#14B8A6', coverId: 'teddy-bear' },
  { id: 'music', name: text('Music', 'Musique', 'مُوسِيقَى'), color: '#8B5CF6', coverId: 'guitar' },
  { id: 'home', name: text('At home', 'Maison', 'الْبَيْت'), color: '#C98A4B', coverId: 'house' },
  { id: 'clothes', name: text('Clothes', 'Vêtements', 'مَلَابِس'), color: '#FF8FBC', coverId: 'shirt' },
  { id: 'daily-life', name: text('Daily life', 'Vie quotidienne', 'الْحَيَاةُ الْيَوْمِيَّة'), color: '#0E8F86', coverId: 'toothbrush' },
  { id: 'feelings', name: text('Feelings', 'Émotions', 'مَشَاعِر'), color: '#FBBF24', coverId: 'face-happy' },
  { id: 'technology', name: text('Technology', 'Technologie', 'تِكْنُولُوجِيَا'), color: '#2563EB', coverId: 'computer' },
  { id: 'robotics', name: text('Robots', 'Robotique', 'رُوبُوتَات'), color: '#8593C4', coverId: 'robot' },
  { id: 'online-safety', name: text('Online safety', 'Sécurité en ligne', 'الْأَمَانُ عَلَى الْإِنْتَرْنِت'), color: '#6938D9', coverId: 'shield' },
  { id: 'nature', name: text('Nature', 'Nature', 'الطَّبِيعَة'), color: '#2E9E5B', coverId: 'tree' },
  { id: 'science', name: text('Science', 'Sciences', 'عُلُوم'), color: '#14B8A6', coverId: 'microscope' },
  { id: 'body', name: text('The body', 'Corps humain', 'جِسْمُ الْإِنْسَان'), color: '#FF6B6B', coverId: 'hand' },
  { id: 'world', name: text('World and travel', 'Monde et voyages', 'الْعَالَمُ وَالسَّفَر'), color: '#E66A1F', coverId: 'compass' },
  { id: 'art', name: text('Art and colours', 'Arts et couleurs', 'فُنُونٌ وَأَلْوَان'), color: '#FF8FBC', coverId: 'palette' },
  { id: 'shapes', name: text('Shapes', 'Formes', 'أَشْكَال'), color: '#8B5CF6', coverId: 'shape-triangle' },
  { id: 'numbers', name: text('Numbers', 'Nombres', 'أَعْدَاد'), color: '#FF9640', coverId: 'number-3' },
  { id: 'letters', name: text('Letters', 'Lettres', 'حُرُوف'), color: '#5CC45A', coverId: 'letter-en-a' },
  { id: 'flags', name: text('Flags', 'Drapeaux', 'أَعْلَام'), color: '#1B46B8', coverId: 'flag-lebanon' },
  { id: 'scenes', name: text('Backgrounds', 'Décors', 'خَلْفِيَّات'), color: '#14B8A6', coverId: 'bg-beach' },
  { id: 'characters', name: text('Characters', 'Personnages', 'شَخْصِيَّات'), color: '#FBBF24', coverId: 'zero' },
  { id: 'celebrations', name: text('Celebrations', 'Fêtes', 'أَعْيَادٌ وَاحْتِفَالَات'), color: '#E45C99', coverId: 'cake' },
  { id: 'lebanon', name: text('Lebanon', 'Liban', 'لُبْنَان'), color: '#E0455A', coverId: 'cedar' },
  { id: 'farm-life', name: text('Farm life', 'Vie à la ferme', 'الْحَيَاةُ فِي الْمَزْرَعَة'), color: '#5CC45A', coverId: 'tractor' },
  { id: 'space', name: text('Space', 'Espace', 'الْفَضَاء'), color: '#47249E', coverId: 'rocket' },
];

export default categories.map((category, order): CategorySeed => ({ ...category, order }));
