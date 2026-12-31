import { definePlural, defineStrings } from '@zero1/i18n';
import type { EventId, RingId } from './rounds.ts';

export const S = defineStrings('calendar', {
  /* Finding. The date is "14th" or "14th of March". */
  askDay: { en: 'Where is the {date}?', fr: 'Où est le {date} ?', ar: 'أَيْنَ الْيَوْمُ {date}؟' },
  askSome: { en: 'Where can we find a {weekday}?', fr: 'Où y a-t-il un {weekday} ?', ar: 'أَيْنَ نَجِدُ يَوْمَ {weekday}؟' },
  askNth: { en: 'Where is the {rank} {weekday}?', fr: 'Où est le {rank} {weekday} ?', ar: 'أَيْنَ يَوْمُ {weekday} {rank}؟' },
  askWeekday: { en: 'Which day of the week is the {date}?', fr: 'Quel jour de la semaine est le {date} ?', ar: 'أَيُّ يَوْمٍ مِنَ الْأُسْبُوعِ هُوَ {date}؟' },
  itIs: { en: 'That is {weekday} the {date}.', fr: 'C’est le {weekday} {date}.', ar: 'هٰذَا يَوْمُ {weekday} {date}.' },
  /* Counting. The length is "in 9 days", "tomorrow" or "9 days ago". */
  today: { en: 'Today is {weekday} the {date}.', fr: 'Aujourd’hui, c’est le {weekday} {date}.', ar: 'الْيَوْمُ هُوَ يَوْمُ {weekday} {date}.' },
  askWhen: { en: '{event} is {length}. When is that?', fr: '{event}, c’est {length}. Quel jour est-ce ?', ar: '{event} {length}. أَيُّ يَوْمٍ هُوَ؟' },
  askAgo: { en: '{event} was {length}. When was that?', fr: '{event}, c’était {length}. Quel jour était-ce ?', ar: '{event}: {length}. أَيُّ يَوْمٍ كَانَ ذٰلِك؟' },
  askUntil: { en: 'How many days until {event}?', fr: 'Combien de jours avant {event} ?', ar: '{event} بَعْدَ كَمْ يَوْم؟' },
  eventOn: { en: '{event} is on {weekday} the {date}.', fr: '{event}, c’est le {weekday} {date}.', ar: '{event}: يَوْمُ {weekday} {date}.' },
  eventWasOn: { en: '{event} was on {weekday} the {date}.', fr: '{event}, c’était le {weekday} {date}.', ar: '{event}: يَوْمُ {weekday} {date}.' },
  eventIn: { en: '{event} is {length}.', fr: '{event}, c’est {length}.', ar: '{event} {length}.' },
  /* The round year */
  next: { en: '{names} … What comes next?', fr: '{names}… Et après ?', ar: '{names} … وَمَاذَا بَعْدَ ذٰلِك؟' },
  after: { en: '{length} after {start}', fr: '{length} après {start}', ar: 'بَعْدَ {start} بِـ{length}' },
  before: { en: '{length} before {start}', fr: '{length} avant {start}', ar: 'قَبْلَ {start} بِـ{length}' },
  askMonth: { en: 'Which month comes {steps}?', fr: 'Quel mois vient {steps} ?', ar: 'أَيُّ شَهْرٍ يَأْتِي {steps}؟' },
  askWeek: { en: 'Which day comes {steps}?', fr: 'Quel jour vient {steps} ?', ar: 'أَيُّ يَوْمٍ يَأْتِي {steps}؟' },
  found: { en: 'It is {name}!', fr: 'C’est {name} !', ar: 'إِنَّهُ {name}!' },
  /* Small words on the board, and for those who listen to the screen */
  unknown: { en: '?', fr: '?', ar: '؟' },
  listen: { en: 'Listen: {text}', fr: 'Écouter : {text}', ar: 'نَسْتَمِع: {text}' },
  page: { en: 'Calendar: {month}', fr: 'Calendrier : {month}', ar: 'التَّقْوِيم: {month}' },
  turnBack: { en: 'Previous month', fr: 'Mois précédent', ar: 'الشَّهْرُ السَّابِق' },
  turnOn: { en: 'Next month', fr: 'Mois suivant', ar: 'الشَّهْرُ التَّالِي' },
  isToday: { en: '{date}, today', fr: '{date}, aujourd’hui', ar: '{date}، الْيَوْم' },
  withEvent: { en: '{date}: {event}', fr: '{date} : {event}', ar: '{date}: {event}' },
  gap: { en: 'Empty place {number}', fr: 'Place vide {number}', ar: 'مَكَانٌ فَارِغٌ {number}' },
  tapHelp: { en: 'Press Enter to put it into the glowing place.', fr: 'Appuie sur Entrée pour le mettre à la place qui brille.', ar: 'بِمِفْتَاحِ الْإِدْخَالِ نَضَعُهُ فِي الْمَكَانِ الْمُضِيء.' },
});

/** A ring that is full. */
export const WHOLE = defineStrings('calendar.whole', {
  week: { en: 'Seven days make a week!', fr: 'Sept jours font une semaine !', ar: 'سَبْعَةُ أَيَّامٍ هِيَ أُسْبُوع!' },
  seasons: { en: 'Four seasons make a year!', fr: 'Quatre saisons font une année !', ar: 'أَرْبَعَةُ فُصُولٍ هِيَ سَنَة!' },
  months: { en: 'Twelve months make a year!', fr: 'Douze mois font une année !', ar: 'اِثْنَا عَشَرَ شَهْرًا هِيَ سَنَة!' },
} satisfies Record<RingId, object>);

/** Something to look forward to. In the middle of a sentence. */
export const EVENT = defineStrings('calendar.event', {
  cake: { en: 'the party', fr: 'la fête', ar: 'الْحَفْلَة' },
  bicycle: { en: 'the bike ride', fr: 'la balade à vélo', ar: 'نُزْهَةُ الدَّرَّاجَات' },
  kite: { en: 'the kite day', fr: 'la journée des cerfs-volants', ar: 'يَوْمُ الطَّائِرَاتِ الْوَرَقِيَّة' },
  ball: { en: 'the big match', fr: 'le grand match', ar: 'الْمُبَارَاةُ الْكَبِيرَة' },
  suitcase: { en: 'the trip', fr: 'le voyage', ar: 'الرِّحْلَة' },
  parasol: { en: 'the day at the beach', fr: 'la journée à la plage', ar: 'يَوْمُ الْبَحْر' },
} satisfies Record<Exclude<EventId, 'star'>, object>);

/* The number stands large on the card, so the digits are those of the reader. */
export const IN_DAYS = definePlural('calendar.in', {
  en: { one: 'tomorrow', other: 'in {count} days' },
  fr: { one: 'demain', other: 'dans {count} jours' },
  ar: { one: 'غَدًا', two: 'بَعْدَ يَوْمَيْن', few: 'بَعْدَ {count} أَيَّام', many: 'بَعْدَ {count} يَوْمًا', other: 'بَعْدَ {count} يَوْم' },
});
export const DAYS_AGO = definePlural('calendar.ago', {
  en: { one: 'yesterday', other: '{count} days ago' },
  fr: { one: 'hier', other: 'il y a {count} jours' },
  ar: { one: 'أَمْسِ', two: 'قَبْلَ يَوْمَيْن', few: 'قَبْلَ {count} أَيَّام', many: 'قَبْلَ {count} يَوْمًا', other: 'قَبْلَ {count} يَوْم' },
});

/** What to do with a pencil. */
export const PAPER = defineStrings('calendar.paper', {
  find: { en: 'Look at the calendar and answer. Circle the day or write its name.', fr: 'Regarde le calendrier et réponds. Entoure le jour ou écris son nom.', ar: 'نَنْظُرُ إِلَى التَّقْوِيمِ وَنُجِيب. نُحِيطُ الْيَوْمَ بِدَائِرَةٍ أَوْ نَكْتُبُ اسْمَه.' },
  count: { en: 'The black day is today. Count the days. Circle the day or write the number.', fr: 'Le jour en noir, c’est aujourd’hui. Compte les jours. Entoure le jour ou écris le nombre.', ar: 'الدَّائِرَةُ السَّوْدَاءُ هِيَ الْيَوْم. نَعُدُّ الْأَيَّام، ثُمَّ نُحِيطُ الْيَوْمَ بِدَائِرَةٍ أَوْ نَكْتُبُ الْعَدَد.' },
  order: { en: 'What is missing in the ring? Write the names.', fr: 'Que manque-t-il dans la ronde ? Écris les noms.', ar: 'مَاذَا يَنْقُصُ فِي الدَّائِرَة؟ نَكْتُبُ الْأَسْمَاء.' },
  steps: { en: 'Count around the ring and write the name.', fr: 'Compte en faisant le tour et écris le nom.', ar: 'نَعُدُّ حَوْلَ الدَّائِرَةِ وَنَكْتُبُ الِاسْم.' },
});
