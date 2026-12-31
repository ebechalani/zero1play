import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'play-it-back', engineId: 'music', group: 'creative', preset: { mode: 'echo' },
    name: text('Play it back', 'Rejoue la mélodie', 'لِنُعِدْ عَزْفَ اللَّحْن'),
    description: text(
      'A friend plays a few notes on a xylophone, and children play them back. The tune grows by one note when all goes well.',
      'Un ami joue quelques notes au xylophone, et les enfants les rejouent. La mélodie s’allonge d’une note quand tout va bien.',
      'يعزف صديق بضع نوتات على الإكسيلوفون، ويعيد الأطفال عزفها. يطول اللحن نوتة واحدة كلما نجحوا.',
    ),
  },
  {
    id: 'piano-free', engineId: 'music', group: 'creative', preset: { mode: 'free' },
    name: text('Free piano', 'Piano libre', 'بِيَانُو حُرّ'),
    description: text(
      'A piano to play as you like. On the hardest level it has two octaves, six instruments and a recorder that writes the notes.',
      'Un piano pour jouer librement. Au niveau le plus difficile, il a deux octaves, six instruments et un enregistreur qui écrit les notes.',
      'بيانو للعزف الحر. في أصعب مستوى له أوكتافان وست آلات ومسجل يكتب النوتات.',
    ),
  },
  {
    id: 'name-the-note', engineId: 'music', group: 'creative', preset: { mode: 'names' },
    name: text('Name the note', 'Nomme la note', 'مَا اسْمُ النُّوتَة؟'),
    description: text(
      'Notes stand on the staff, and children find their names. From five notes up to the treble and the bass clef.',
      'Des notes sont sur la portée, et les enfants trouvent leurs noms. De cinq notes jusqu’aux clés de sol et de fa.',
      'نوتات على المدرج الموسيقي، ويجد الأطفال أسماءها. من خمس نوتات حتى مفتاحي صول وفا.',
    ),
  },
  {
    id: 'read-and-play', engineId: 'music', group: 'creative', preset: { mode: 'read' },
    name: text('Read and play', 'Lis et joue', 'لِنَقْرَأْ وَنَعْزِفْ'),
    description: text(
      'Children read a song line by line and play it on the piano. At the end they hear all of it. You choose the songs.',
      'Les enfants lisent une chanson ligne par ligne et la jouent au piano. À la fin, ils l’entendent en entier. Vous choisissez les chansons.',
      'يقرأ الأطفال أغنية سطرًا بعد سطر ويعزفونها على البيانو، ثم يسمعونها كاملة في النهاية. يمكنك اختيار الأغاني.',
    ),
  },
  {
    id: 'clap-the-rhythm', engineId: 'music', group: 'creative', preset: { mode: 'rhythm' },
    name: text('Drum the rhythm', 'Tape le rythme', 'لِنَقْرَعِ الْإِيقَاع'),
    description: text(
      'A friend beats a rhythm on a drum, and children beat it back. Being faster or slower does not matter.',
      'Un ami tape un rythme sur un tambour, et les enfants le retapent. Peu importe s’ils vont plus vite ou plus lentement.',
      'يقرع صديق إيقاعًا على الطبل، ويعيده الأطفال. لا يهم إن كانوا أسرع أو أبطأ.',
    ),
  },
];

export default templates;
