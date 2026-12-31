import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'the-continents', engineId: 'map', group: 'science', preset: { topic: 'continents' },
    name: text('The big puzzle of the world', 'Le grand puzzle du monde', 'أُحْجِيَةُ الْعَالَمِ الْكَبِيرَة'),
    description: text(
      'Children put the continents, and later the oceans, in their place on a map of the world, and then find them by their names.',
      'Les enfants placent les continents, puis les océans, sur une carte du monde, et les retrouvent ensuite par leur nom.',
      'يضع الأطفال القارات ثم المحيطات في أماكنها على خريطة العالم، ثم يجدونها بأسمائها.',
    ),
  },
  {
    id: 'find-the-country', engineId: 'map', group: 'science', preset: { topic: 'countries', region: 'mediterranean' },
    name: text('Find the country', 'Trouve le pays', 'أَيْنَ الْبَلَد؟'),
    description: text(
      'Children put countries into the map like pieces of a puzzle and find them by their names. Choose the part of the world. The first round begins with Lebanon wherever it is on the map. Only members of the United Nations are asked for.',
      'Les enfants placent les pays comme les pièces d’un puzzle et les retrouvent par leur nom. Choisissez la région du monde. La première manche commence par le Liban s’il figure sur la carte. Seuls des membres des Nations unies sont demandés.',
      'يضع الأطفال البلدان في الخريطة كقطع الأحجية ويجدونها بأسمائها. اختر المنطقة. تتضمن الجولة الأولى لبنان إن كان على الخريطة. لا يُسأل إلا عن دول أعضاء في الأمم المتحدة.',
    ),
  },
  {
    id: 'regions-of-lebanon', engineId: 'map', group: 'science', preset: { topic: 'lebanon' },
    name: text('My Lebanon', 'Mon Liban', 'لُبْنَانُ بَلَدِي'),
    description: text(
      'Children put together the map of Lebanon from eight governorates and later find their capitals. The borders are simplified, and Keserwan-Jbeil, a governorate of its own since 2017, is still shown as a part of Mount Lebanon.',
      'Les enfants reconstituent la carte du Liban avec huit gouvernorats, puis en trouvent les chefs-lieux. Les limites sont simplifiées, et le Kesrouan-Jbeil, gouvernorat à part entière depuis 2017, reste ici rattaché au Mont-Liban.',
      'يركب الأطفال خريطة لبنان من ثماني محافظات، ثم يجدون مراكزها. الحدود مبسطة، وتظهر كسروان جبيل، وهي محافظة مستقلة منذ 2017، ضمن جبل لبنان.',
    ),
  },
  {
    id: 'where-do-they-live', engineId: 'map', group: 'science', preset: { topic: 'animals' },
    name: text('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيشُ الْحَيَوَانَات؟'),
    description: text(
      'Children bring animals to the forest, the savanna, the desert, the sea or the ice, and at the highest level to their continent.',
      'Les enfants conduisent les animaux dans la forêt, la savane, le désert, la mer ou les glaces, et au dernier niveau sur leur continent.',
      'يأخذ الأطفال الحيوانات إلى الغابة أو السافانا أو الصحراء أو البحر أو الجليد، وفي المستوى الأعلى إلى قاراتها.',
    ),
  },
  {
    id: 'famous-places', engineId: 'map', group: 'science', preset: { topic: 'buildings' },
    name: text('Famous places', 'Lieux célèbres', 'أَمَاكِنُ شَهِيرَة'),
    description: text(
      'Children take twelve famous places, from the temples of Baalbek to Machu Picchu, to their countries. Every one of them has something true to tell.',
      'Les enfants amènent douze lieux célèbres, des temples de Baalbek au Machu Picchu, dans leur pays. Chacun a quelque chose de vrai à raconter.',
      'يأخذ الأطفال اثني عشر مكانًا شهيرًا، من معابد بعلبك إلى ماتشو بيتشو، إلى بلدانها. ولكل منها معلومة حقيقية يخبرها.',
    ),
  },
];

export default templates;
