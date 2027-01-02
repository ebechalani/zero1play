import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';
import { isBlack, type PicturedInstrument } from '../kit/music/index.ts';
import type { Song } from './tunes.ts';

/** What children hear, and what screen readers say. */
export const S = defineStrings('music', {
  xylophone: { en: 'Xylophone', fr: 'Xylophone', ar: 'إِكْسِيلُوفُون' },
  piano: { en: 'Piano', fr: 'Piano', ar: 'بِيَانُو' },
  drum: { en: 'Drum', fr: 'Tambour', ar: 'طَبْل' },
  flute: { en: 'Flute', fr: 'Flûte', ar: 'فُلُوت' },
  trumpet: { en: 'Trumpet', fr: 'Trompette', ar: 'بُوق' },
  harp: { en: 'Harp', fr: 'Harpe', ar: 'قِيثَارَة' },
  instruments: { en: 'Instruments', fr: 'Instruments', ar: 'اَلْآلَات' },

  again: { en: 'Hear it again', fr: 'Écouter encore', ar: 'لِنَسْمَعْ مَرَّةً أُخْرَى' },
  listen: { en: 'Listen', fr: 'Écoute', ar: 'لِنَسْتَمِعْ' },
  yourTurn: { en: 'Now you', fr: 'À toi', ar: 'حَانَ دَوْرُنَا' },
  notesDone: { en: '{done} of {count} notes', fr: 'Notes jouées : {done} sur {count}', ar: 'النُّوتَات: {done} مِنْ {count}' },
  tryNote: { en: '{name} is not next', fr: 'Ce n’est pas encore {name}', ar: 'لَمْ يَحِنْ دَوْرُ {name}' },
  nextNote: { en: 'Next: {name}', fr: 'Ensuite : {name}', ar: 'اَلتَّالِي: {name}' },

  done: { en: 'Done', fr: 'Fini', ar: 'اِنْتَهَيْنَا' },
  record: { en: 'Record', fr: 'Enregistrer', ar: 'تَسْجِيل' },
  stop: { en: 'Stop', fr: 'Arrêter', ar: 'إِيقَاف' },
  play: { en: 'Play my music', fr: 'Écouter ma musique', ar: 'لِنَسْمَعْ مُوسِيقَانَا' },
  clear: { en: 'Clear', fr: 'Effacer', ar: 'مَسْح' },
  mySheet: { en: 'What was played last', fr: 'Les dernières notes jouées', ar: 'آخِرُ مَا عَزَفْنَاهُ' },

  staff: { en: 'Notes on the staff', fr: 'Notes sur la portée', ar: 'نُوتَاتٌ عَلَى الْمُدَرَّج' },
  noteNumber: { en: 'Note {n}', fr: 'Note {n}', ar: 'اَلنُّوتَةُ {n}' },
  isCalled: { en: 'Note {n} is {name}', fr: 'La note {n}, c’est {name}', ar: 'اَلنُّوتَةُ {n} هِيَ {name}' },
  oneOfTwo: { en: '{one} or {other}?', fr: '{one} ou {other} ?', ar: '{one} أَمْ {other}؟' },
  names: { en: 'Names of the notes', fr: 'Noms des notes', ar: 'أَسْمَاءُ النُّوتَات' },

  long: { en: 'long', fr: 'long', ar: 'طَوِيل' },
  short: { en: 'short', fr: 'court', ar: 'قَصِير' },
  pause: { en: 'pause', fr: 'silence', ar: 'سُكُوت' },
  rhythmIs: { en: 'The rhythm: {beats}', fr: 'Le rythme : {beats}', ar: 'اَلْإِيقَاع: {beats}' },
  tooFew: { en: 'There are more beats', fr: 'Il y a encore des coups', ar: 'بَقِيَتْ ضَرَبَاتٌ أُخْرَى' },
  almost: { en: 'Almost! Listen again', fr: 'Presque ! Écoute encore', ar: 'كِدْنَا نَنْجَحُ! لِنَسْتَمِعْ مَرَّةً أُخْرَى' },

  frere: { en: 'Frère Jacques', fr: 'Frère Jacques', ar: 'فْرِير جَاك' },
  twinkle: { en: 'Twinkle, Twinkle, Little Star', fr: 'Ah ! vous dirai-je, maman', ar: 'اَلنَّجْمَةُ الصَّغِيرَة' },
  auClair: { en: 'Au clair de la lune', fr: 'Au clair de la lune', ar: 'فِي ضَوْءِ الْقَمَر' },
  ode: { en: 'Ode to Joy', fr: 'L’Hymne à la joie', ar: 'نَشِيدُ الْفَرَح' },
  own: { en: 'A little song', fr: 'Une petite chanson', ar: 'أُغْنِيَةٌ صَغِيرَة' },

  paperNames: { en: 'Write the name of each note.', fr: 'Écris le nom de chaque note.', ar: 'نَكْتُبُ اسْمَ كُلِّ نُوتَة.' },
  paperDraw: { en: 'Draw the notes on the staff. Their names are below.', fr: 'Dessine les notes sur la portée. Leurs noms sont en dessous.', ar: 'نَرْسُمُ النُّوتَاتِ عَلَى الْمُدَرَّج. أَسْمَاؤُهَا مَكْتُوبَةٌ تَحْتَهُ.' },
});

export const BEATS = definePlural('music.beats', {
  en: { one: '{count} beat', other: '{count} beats' },
  fr: { one: '{count} coup', other: '{count} coups' },
  ar: { one: 'ضَرْبَةٌ وَاحِدَة', two: 'ضَرْبَتَان', few: '{count} ضَرَبَات', other: '{count} ضَرْبَة' },
});

/** Below a staff there is no room for "fa dièse": it would run into the names beside it. */
export const shortName = (pitch: number, nameOf: (pitch: number) => string) => (isBlack(pitch) ? `${nameOf(pitch - 1)}♯` : nameOf(pitch));
export const INSTRUMENT_NAMES: Record<PicturedInstrument, Phrase> = { keys: S.piano, xylophone: S.xylophone, flute: S.flute, trumpet: S.trumpet, harp: S.harp, handdrum: S.drum };
export const SONG_TITLES: Record<Song, Phrase> = { 'frere-jacques': S.frere, twinkle: S.twinkle, 'au-clair': S.auClair, ode: S.ode, own: S.own };
