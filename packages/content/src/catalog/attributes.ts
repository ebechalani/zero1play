// The facts a picture can carry. Each of them can become a sorting game: the question is
// what the child hears, and every value is the label of a basket. Labels are therefore
// short, and the colours inside one attribute are far apart. An icon is a sign for the whole
// basket, not just an example of what goes in: a tractor for the farm, not a cow. Where no
// picture says it clearly, there is none.
import { text } from '../text.ts';
import type { AttributeSeed } from './types.ts';

const attributes: AttributeSeed[] = [
  {
    id: 'color',
    name: text('Colour', 'Couleur', 'اللَّوْن'),
    question: text('What colour are they?', 'De quelle couleur sont-ils ?', 'مَا لَوْنُهَا؟'),
    values: [
      { id: 'red', name: text('Red', 'Rouge', 'أَحْمَر'), color: '#EF4A4A', iconId: 'paint-red' },
      { id: 'orange', name: text('Orange', 'Orange', 'بُرْتُقَالِيّ'), color: '#FF9640', iconId: 'paint-orange' },
      { id: 'yellow', name: text('Yellow', 'Jaune', 'أَصْفَر'), color: '#FBBF24', iconId: 'paint-yellow' },
      { id: 'green', name: text('Green', 'Vert', 'أَخْضَر'), color: '#5CC45A', iconId: 'paint-green' },
      { id: 'blue', name: text('Blue', 'Bleu', 'أَزْرَق'), color: '#2563EB', iconId: 'paint-blue' },
      { id: 'purple', name: text('Purple', 'Violet', 'بَنَفْسَجِيّ'), color: '#8B5CF6', iconId: 'paint-purple' },
      { id: 'pink', name: text('Pink', 'Rose', 'زَهْرِيّ'), color: '#FF8FBC' },
      { id: 'brown', name: text('Brown', 'Marron', 'بُنِّيّ'), color: '#8E5A34' },
      { id: 'black', name: text('Black', 'Noir', 'أَسْوَد'), color: '#1E2A5A' },
      { id: 'white', name: text('White', 'Blanc', 'أَبْيَض'), color: '#F1F5FF' },
      { id: 'grey', name: text('Grey', 'Gris', 'رَمَادِيّ'), color: '#8593C4' },
    ],
  },
  {
    id: 'life',
    name: text('Domestic or wild', 'Domestique ou sauvage', 'أَلِيفٌ أَوْ بَرِّيّ'),
    question: text('Do they live with people or in the wild?', 'Vivent-ils avec nous ou dans la nature ?', 'أَتَعِيشُ مَعَ النَّاسِ أَمْ فِي الْبَرِّيَّة؟'),
    values: [
      { id: 'domestic', name: text('Domestic', 'Domestique', 'أَلِيف'), color: '#FF9640', iconId: 'house' },
      { id: 'wild', name: text('Wild', 'Sauvage', 'بَرِّيّ'), color: '#2E9E5B', iconId: 'mountain' },
    ],
  },
  {
    id: 'habitat',
    name: text('Habitat', 'Milieu de vie', 'مَكَانُ الْعَيْش'),
    question: text('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيش؟'),
    values: [
      { id: 'farm', name: text('Farm', 'Ferme', 'مَزْرَعَة'), color: '#FF6B6B', iconId: 'tractor' },
      { id: 'home', name: text('Home', 'Maison', 'بَيْت'), color: '#8B5CF6', iconId: 'house' },
      { id: 'forest', name: text('Forest', 'Forêt', 'غَابَة'), color: '#5CC45A', iconId: 'tree' },
      { id: 'savanna', name: text('Savanna', 'Savane', 'سَافَانَا'), color: '#FBBF24', iconId: 'sun' },
      { id: 'jungle', name: text('Jungle', 'Jungle', 'أَدْغَال'), color: '#14B8A6', iconId: 'leaf' },
      { id: 'sea', name: text('Sea', 'Mer', 'بَحْر'), color: '#2563EB', iconId: 'boat' },
      { id: 'desert', name: text('Desert', 'Désert', 'صَحْرَاء'), color: '#C98A4B', iconId: 'pyramid' },
      { id: 'polar', name: text('Snow and ice', 'Neige et glace', 'ثَلْجٌ وَجَلِيد'), color: '#B7C4E6', iconId: 'snowflake' },
      { id: 'garden', name: text('Garden', 'Jardin', 'حَدِيقَة'), color: '#FF8FBC', iconId: 'flower' },
    ],
  },
  {
    id: 'movement',
    name: text('Movement', 'Déplacement', 'طَرِيقَةُ الْحَرَكَة'),
    question: text('How do they move?', 'Comment se déplacent-ils ?', 'كَيْفَ تَتَحَرَّك؟'),
    values: [
      { id: 'walk', name: text('They walk', 'Ils marchent', 'تَمْشِي'), color: '#FF9640', iconId: 'foot' },
      { id: 'swim', name: text('They swim', 'Ils nagent', 'تَسْبَح'), color: '#2563EB' },
      { id: 'fly', name: text('They fly', 'Ils volent', 'تَطِير'), color: '#FBBF24', iconId: 'cloud' },
      { id: 'crawl', name: text('They crawl', 'Ils rampent', 'تَزْحَف'), color: '#5CC45A' },
      { id: 'hop', name: text('They hop', 'Ils sautent', 'تَقْفِز'), color: '#8B5CF6' },
    ],
  },
  {
    id: 'covering',
    name: text('Body covering', 'Ce qui couvre le corps', 'غِطَاءُ الْجِسْم'),
    question: text('What covers their body?', "Qu'est-ce qui recouvre leur corps ?", 'مَاذَا يُغَطِّي جِسْمَهَا؟'),
    values: [
      { id: 'fur', name: text('Fur', 'Poils', 'فَرْو'), color: '#FF9640' },
      { id: 'feathers', name: text('Feathers', 'Plumes', 'رِيش'), color: '#2563EB' },
      { id: 'scales', name: text('Scales', 'Écailles', 'حَرَاشِف'), color: '#5CC45A' },
      { id: 'shell', name: text('Shell', 'Carapace ou coquille', 'قَوْقَعَة'), color: '#8B5CF6' },
      { id: 'skin', name: text('Bare skin', 'Peau nue', 'جِلْدٌ فَقَطْ'), color: '#FF8FBC' },
    ],
  },
  {
    id: 'legs',
    name: text('Number of legs', 'Nombre de pattes', 'عَدَدُ الْأَرْجُل'),
    question: text('How many legs do they have?', 'Combien de pattes ont-ils ?', 'كَمْ رِجْلًا لَهَا؟'),
    values: [
      { id: '0', name: text('No legs', 'Aucune patte', 'بِلَا أَرْجُل'), color: '#8593C4', iconId: 'number-0' },
      { id: '2', name: text('Two legs', 'Deux pattes', 'رِجْلَان'), color: '#2563EB', iconId: 'number-2' },
      { id: '4', name: text('Four legs', 'Quatre pattes', 'أَرْبَعُ أَرْجُل'), color: '#FF9640', iconId: 'number-4' },
      { id: '6', name: text('Six legs', 'Six pattes', 'سِتُّ أَرْجُل'), color: '#5CC45A', iconId: 'number-6' },
      { id: '8', name: text('Eight legs', 'Huit pattes', 'ثَمَانِي أَرْجُل'), color: '#8B5CF6', iconId: 'number-8' },
    ],
  },
  {
    id: 'food-group',
    name: text('Food group', "Famille d'aliments", 'نَوْعُ الطَّعَام'),
    question: text('What kind of food is it?', "Quelle sorte d'aliment est-ce ?", 'مَا نَوْعُ هٰذَا الطَّعَام؟'),
    values: [
      { id: 'fruit', name: text('Fruit', 'Fruits', 'فَوَاكِه'), color: '#FF6B6B' },
      { id: 'vegetable', name: text('Vegetables', 'Légumes', 'خُضَار'), color: '#5CC45A' },
      { id: 'dairy', name: text('Dairy', 'Produits laitiers', 'أَلْبَانٌ وَأَجْبَان'), color: '#93B8FF' },
      { id: 'grain', name: text('Bread and grains', 'Pain et céréales', 'خُبْزٌ وَحُبُوب'), color: '#C98A4B' },
      { id: 'sweet', name: text('Sweets', 'Produits sucrés', 'حَلَوِيَّات'), color: '#FF8FBC' },
    ],
  },
  {
    id: 'taste',
    name: text('Taste', 'Goût', 'الطَّعْم'),
    question: text('How do they taste?', 'Quel goût ont-ils ?', 'مَا طَعْمُهَا؟'),
    values: [
      { id: 'sweet', name: text('Sweet', 'Sucré', 'حُلْو'), color: '#FF8FBC' },
      { id: 'sour', name: text('Sour', 'Acide', 'حَامِض'), color: '#FBBF24' },
      { id: 'salty', name: text('Salty', 'Salé', 'مَالِح'), color: '#2563EB' },
    ],
  },
  {
    id: 'travels',
    name: text('Land, water, air or space', 'Terre, eau, air ou espace', 'بَرٌّ أَوْ مَاءٌ أَوْ جَوٌّ أَوْ فَضَاء'),
    question: text('Where do they travel?', 'Où se déplacent-ils ?', 'أَيْنَ تَتَنَقَّل؟'),
    values: [
      { id: 'land', name: text('Land', 'Terre', 'بَرّ'), color: '#5CC45A', iconId: 'traffic-light' },
      { id: 'water', name: text('Water', 'Eau', 'مَاء'), color: '#2563EB', iconId: 'fish' },
      { id: 'air', name: text('Air', 'Air', 'جَوّ'), color: '#93B8FF', iconId: 'cloud' },
      { id: 'space', name: text('Space', 'Espace', 'فَضَاء'), color: '#8B5CF6', iconId: 'planet' },
    ],
  },
  {
    id: 'wheels',
    name: text('Number of wheels', 'Nombre de roues', 'عَدَدُ الْعَجَلَات'),
    question: text('How many wheels do they have?', 'Combien de roues ont-ils ?', 'كَمْ عَجَلَةً لَهَا؟'),
    values: [
      { id: '0', name: text('No wheels', 'Aucune roue', 'بِلَا عَجَلَات'), color: '#8593C4', iconId: 'number-0' },
      { id: '2', name: text('Two wheels', 'Deux roues', 'عَجَلَتَان'), color: '#2563EB', iconId: 'number-2' },
      { id: '3', name: text('Three wheels', 'Trois roues', 'ثَلَاثُ عَجَلَات'), color: '#5CC45A', iconId: 'number-3' },
      { id: '4', name: text('Four wheels', 'Quatre roues', 'أَرْبَعُ عَجَلَات'), color: '#FF9640', iconId: 'number-4' },
      { id: 'many', name: text('Many wheels', 'Beaucoup de roues', 'عَجَلَاتٌ كَثِيرَة'), color: '#8B5CF6' },
    ],
  },
  {
    id: 'room',
    name: text('Place', 'Lieu', 'الْمَكَان'),
    question: text('Where do they belong?', 'Où est leur place ?', 'أَيْنَ مَكَانُهَا؟'),
    values: [
      { id: 'bedroom', name: text('Bedroom', 'Chambre', 'غُرْفَةُ نَوْم'), color: '#8B5CF6', iconId: 'moon' },
      { id: 'kitchen', name: text('Kitchen', 'Cuisine', 'مَطْبَخ'), color: '#FF9640', iconId: 'bread' },
      { id: 'bathroom', name: text('Bathroom', 'Salle de bains', 'حَمَّام'), color: '#14B8A6' },
      { id: 'classroom', name: text('Classroom', 'Classe', 'صَفّ'), color: '#FF6B6B', iconId: 'backpack' },
      { id: 'outdoors', name: text('Outdoors', 'Dehors', 'خَارِجَ الْبَيْت'), color: '#5CC45A', iconId: 'tree' },
    ],
  },
  {
    id: 'power',
    name: text('Electric or by hand', 'Électrique ou à la main', 'كَهْرَبَائِيٌّ أَوْ يَدَوِيّ'),
    question: text('How do they work?', 'Comment fonctionnent-ils ?', 'كَيْفَ تَعْمَل؟'),
    values: [
      { id: 'electric', name: text('Electric', 'Électrique', 'كَهْرَبَائِيّ'), color: '#FBBF24', iconId: 'battery' },
      { id: 'manual', name: text('By hand', 'À la main', 'يَدَوِيّ'), color: '#2563EB', iconId: 'hand' },
    ],
  },
  {
    id: 'io',
    name: text('Input or output', 'Entrée ou sortie', 'إِدْخَالٌ أَوْ إِخْرَاج'),
    question: text('Do they send messages to the computer or to us?', "Envoient-ils des messages à l'ordinateur ou à nous ?", 'أَتُرْسِلُ الرَّسَائِلَ إِلَى الْحَاسُوبِ أَمْ إِلَيْنَا؟'),
    values: [
      { id: 'input', name: text('Input', 'Entrée', 'إِدْخَال'), color: '#2563EB', iconId: 'computer' },
      { id: 'output', name: text('Output', 'Sortie', 'إِخْرَاج'), color: '#FF9640', iconId: 'face-happy' },
    ],
  },
  {
    id: 'sharing',
    name: text('Private or okay to share', 'Privé ou à partager', 'خَاصٌّ أَوْ لِلْمُشَارَكَة'),
    question: text('Can I tell everybody online?', 'Je peux le dire à tout le monde sur internet ?', 'هَلْ أُخْبِرُ الْجَمِيعَ بِهِ عَلَى الْإِنْتَرْنِت؟'),
    values: [
      { id: 'private', name: text('Private', 'Privé', 'خَاصّ'), color: '#8B5CF6', iconId: 'padlock' },
      { id: 'ok', name: text('Okay to share', 'Je peux partager', 'أُشَارِكُه'), color: '#5CC45A', iconId: 'envelope' },
    ],
  },
  {
    id: 'sides',
    name: text('Number of sides', 'Nombre de côtés', 'عَدَدُ الْأَضْلَاع'),
    question: text('How many sides do they have?', 'Combien de côtés ont-elles ?', 'كَمْ ضِلْعًا لَهَا؟'),
    values: [
      { id: '0', name: text('No sides', 'Aucun côté', 'بِلَا أَضْلَاع'), color: '#8593C4', iconId: 'number-0' },
      { id: '3', name: text('Three sides', 'Trois côtés', 'ثَلَاثَةُ أَضْلَاع'), color: '#5CC45A', iconId: 'number-3' },
      { id: '4', name: text('Four sides', 'Quatre côtés', 'أَرْبَعَةُ أَضْلَاع'), color: '#FF9640', iconId: 'number-4' },
      { id: '6', name: text('Six sides', 'Six côtés', 'سِتَّةُ أَضْلَاع'), color: '#8B5CF6', iconId: 'number-6' },
    ],
  },
  {
    id: 'living',
    name: text('Alive or not', 'Vivant ou non', 'حَيٌّ أَوْ غَيْرُ حَيّ'),
    question: text('Are they alive?', 'Sont-ils vivants ?', 'هَلْ هِيَ كَائِنَاتٌ حَيَّة؟'),
    values: [
      { id: 'living', name: text('Alive', 'Vivant', 'حَيّ'), color: '#5CC45A', iconId: 'shape-heart' },
      { id: 'non-living', name: text('Not alive', 'Non vivant', 'غَيْرُ حَيّ'), color: '#8593C4', iconId: 'gear' },
    ],
  },
  {
    id: 'season',
    name: text('Season', 'Saison', 'الْفَصْل'),
    question: text('Are they for winter or for summer?', "Est-ce pour l'hiver ou pour l'été ?", 'أَهِيَ لِلشِّتَاءِ أَمْ لِلصَّيْف؟'),
    values: [
      { id: 'winter', name: text('Winter', 'Hiver', 'شِتَاء'), color: '#2563EB', iconId: 'snowflake' },
      { id: 'summer', name: text('Summer', 'Été', 'صَيْف'), color: '#FBBF24', iconId: 'sun' },
    ],
  },
  {
    id: 'sound',
    name: text('Loud or quiet', 'Bruyant ou silencieux', 'صَاخِبٌ أَوْ هَادِئ'),
    question: text('Are they loud or quiet?', 'Font-ils beaucoup de bruit ou très peu ?', 'أَصَوْتُهَا عَالٍ أَمْ هَادِئ؟'),
    values: [
      { id: 'loud', name: text('Loud', 'Bruyant', 'صَوْتٌ عَالٍ'), color: '#FF6B6B', iconId: 'speaker' },
      { id: 'quiet', name: text('Quiet', 'Silencieux', 'صَوْتٌ هَادِئ'), color: '#14B8A6', iconId: 'face-calm' },
    ],
  },
  {
    id: 'made',
    name: text('Natural or made by people', 'Naturel ou fabriqué', 'طَبِيعِيٌّ أَوْ مِنْ صُنْعِ الْإِنْسَان'),
    question: text('Do they come from nature, or did people make them?', "Viennent-ils de la nature ou les a-t-on fabriqués ?", 'أَهِيَ مِنَ الطَّبِيعَةِ أَمْ مِنْ صُنْعِ الْإِنْسَان؟'),
    values: [
      { id: 'natural', name: text('Natural', 'Naturel', 'طَبِيعِيّ'), color: '#5CC45A', iconId: 'leaf' },
      { id: 'human-made', name: text('Made by people', 'Fabriqué', 'مَصْنُوع'), color: '#2563EB', iconId: 'hand' },
    ],
  },
  {
    id: 'sense',
    name: text('Sense', 'Sens', 'الْحَاسَّة'),
    question: text('Which sense do we use for them?', 'Quel sens utilisons-nous ?', 'أَيَّ حَاسَّةٍ نَسْتَعْمِل؟'),
    values: [
      { id: 'see', name: text('Sight', 'Vue', 'الْبَصَر'), color: '#2563EB', iconId: 'eye' },
      { id: 'hear', name: text('Hearing', 'Ouïe', 'السَّمْع'), color: '#8B5CF6', iconId: 'ear' },
      { id: 'smell', name: text('Smell', 'Odorat', 'الشَّمّ'), color: '#5CC45A', iconId: 'nose' },
      { id: 'taste', name: text('Taste', 'Goût', 'الذَّوْق'), color: '#FF8FBC', iconId: 'mouth' },
      { id: 'touch', name: text('Touch', 'Toucher', 'اللَّمْس'), color: '#FF9640', iconId: 'hand' },
    ],
  },
];

export default attributes;
