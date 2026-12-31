import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'read-the-clock', engineId: 'clock', group: 'math', preset: { mode: 'read' },
    name: text('Read the clock', 'Lire l’heure', 'لِنَقْرَأِ السَّاعَة'),
    description: text(
      'A clock with hands shows a time, and children find it in digits or in words: first full and half hours, then five-minute steps, and finally every minute with times such as 15:40.',
      'Une horloge à aiguilles indique une heure, et les enfants la retrouvent en chiffres ou en mots : d’abord les heures pile et les demi-heures, puis de cinq en cinq minutes, enfin à la minute près avec des heures comme 15:40.',
      'تشير ساعة ذات عقارب إلى وقت، ويجده الأطفال بالأرقام أو بالكلمات: أولًا الساعات الكاملة وأنصافها، ثم كل خمس دقائق، وأخيرًا كل دقيقة مع أوقات مثل 15:40.',
    ),
  },
  {
    id: 'set-the-clock', engineId: 'clock', group: 'math', preset: { mode: 'set' },
    name: text('Set the clock', 'Régler l’horloge', 'لِنَضْبِطِ السَّاعَة'),
    description: text(
      'Children read or hear a time and turn the hands with a finger, with buttons or with keys. As in a real clock, the short hand moves along with the long one.',
      'Les enfants lisent ou entendent une heure et tournent les aiguilles avec le doigt, des boutons ou le clavier. Comme dans une vraie horloge, la petite aiguille avance avec la grande.',
      'يقرأ الأطفال وقتًا أو يسمعونه، ويديرون العقارب بالإصبع أو بالأزرار أو بلوحة المفاتيح. وكما في الساعة الحقيقية يتحرك العقرب القصير مع الطويل.',
    ),
  },
  {
    id: 'how-much-later', engineId: 'clock', group: 'math', preset: { mode: 'later' },
    name: text('What time will it be?', 'Quelle heure sera-t-il ?', 'كَمْ سَتَكُونُ السَّاعَة؟'),
    description: text(
      'Time goes by between breakfast, school, the playground and bed. Children work out what time it will be in half an hour, in twenty minutes, or later than the next full hour.',
      'Le temps passe entre le petit-déjeuner, l’école, l’aire de jeux et le lit. Les enfants calculent l’heure qu’il sera dans une demi-heure, dans vingt minutes ou après la prochaine heure pile.',
      'يمر الوقت بين الفطور والمدرسة والحديقة والنوم. يحسب الأطفال كم ستكون الساعة بعد نصف ساعة أو بعد عشرين دقيقة أو بعد تجاوز الساعة الكاملة التالية.',
    ),
  },
];

export default templates;
