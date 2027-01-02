import { defineStrings, type Phrase } from '@zero1/i18n';
import type { Gate } from './gates.ts';
import type { TaskId } from './names.ts';
import type { Kind } from './parts.ts';

export const S = defineStrings('circuit', {
  board: { en: 'Board with {cols} by {rows} studs', fr: 'Plateau de {cols} sur {rows} plots', ar: 'لَوْحَةٌ مِنْ {cols} فِي {rows}' },
  stud: { en: 'column {x}, row {y}', fr: 'colonne {x}, ligne {y}', ar: 'الْعَمُودُ {x}، الصَّفُّ {y}' },
  shelf: { en: 'Parts', fr: 'Pièces', ar: 'الْقِطَع' },
  help: {
    en: 'Press Enter to take a part, choose a stud with the arrow keys, then press Enter again. On the board, Enter turns or switches it, R turns it, and Delete puts it away.',
    fr: 'Appuie sur Entrée pour prendre une pièce, choisis un plot avec les flèches, puis appuie encore sur Entrée. Sur le plateau, Entrée la tourne ou l’actionne, R la tourne et Suppr la range.',
    ar: 'نَضْغَطُ «إِدْخَال» لِنَأْخُذَ قِطْعَةً، وَنَخْتَارُ مَكَانًا بِالْأَسْهُمِ، ثُمَّ نَضْغَطُ «إِدْخَال» مَرَّةً أُخْرَى. عَلَى اللَّوْحَةِ يُدِيرُ «إِدْخَال» الْقِطْعَةَ أَوْ يُشَغِّلُهَا، وَيُدِيرُهَا R، وَيُعِيدُهَا «حَذْف» إِلَى مَكَانِهَا.',
  },
  turn: { en: 'Turn', fr: 'Tourner', ar: 'نُدِيرُ الْقِطْعَة' },
  away: { en: 'Put away', fr: 'Ranger', ar: 'نُعِيدُ الْقِطْعَة' },
  undo: { en: 'Undo', fr: 'Annuler', ar: 'خُطْوَةٌ إِلَى الْوَرَاء' },
  done: { en: 'Finished', fr: 'J’ai fini', ar: 'اِنْتَهَيْنَا' },
  goal: { en: 'This is how it should be', fr: 'Voilà ce qu’il faut obtenir', ar: 'هٰكَذَا نُرِيدُهَا' },

  marked: { en: '{part} {mark}', fr: '{part} {mark}', ar: '{part} {mark}' },
  state: { en: '{part}: {state}', fr: '{part} : {state}', ar: '{part}: {state}' },
  lit: { en: 'shines', fr: 'brille', ar: 'يُضِيء' },
  bright: { en: 'shines brightly', fr: 'brille fort', ar: 'يُضِيءُ بِقُوَّة' },
  dim: { en: 'shines softly', fr: 'brille faiblement', ar: 'ضَوْءٌ خَافِت' },
  dark: { en: 'dark', fr: 'éteinte', ar: 'مُطْفَأ' },
  runs: { en: 'turns', fr: 'tourne', ar: 'يَدُور' },
  sounds: { en: 'buzzes', fr: 'sonne', ar: 'يَطِنّ' },
  still: { en: 'does nothing', fr: 'ne fait rien', ar: 'لَا يَعْمَل' },
  on: { en: 'on', fr: 'fermé', ar: 'يَعْمَل' },
  off: { en: 'off', fr: 'ouvert', ar: 'لَا يَعْمَل' },
  tired: { en: 'too much current', fr: 'trop de courant', ar: 'تَيَّارٌ قَوِيٌّ جِدًّا' },

  blocked: { en: 'The current cannot get through that.', fr: 'Le courant ne passe pas là-dedans.', ar: 'لَا يَمُرُّ التَّيَّارُ مِنْ هُنَا.' },
  open: { en: 'The circuit is still open.', fr: 'Le circuit est encore ouvert.', ar: 'اَلدَّائِرَةُ مَا زَالَتْ مَفْتُوحَةً.' },
  empty: { en: 'What gives the current?', fr: 'Qui donne le courant ?', ar: 'مَا الَّذِي يُعْطِي التَّيَّارَ؟' },
  tooMuch: { en: 'Too much current! The fuse stops it.', fr: 'Trop de courant ! Le fusible le coupe.', ar: 'تَيَّارٌ قَوِيٌّ جِدًّا! اَلْمُنْصَهِرُ يَقْطَعُه.' },
  metal: { en: 'Metal lets the current through.', fr: 'Le métal laisse passer le courant.', ar: 'اَلْمَعْدِنُ يُمَرِّرُ التَّيَّار.' },
  notYet: { en: 'Not like the picture yet.', fr: 'Ce n’est pas encore comme sur l’image.', ar: 'لَيْسَ مِثْلَ الصُّورَةِ بَعْد.' },

  missingLamp: { en: 'The lamp is dark. What is missing?', fr: 'La lampe est éteinte. Que manque-t-il ?', ar: 'اَلْمِصْبَاحُ مُطْفَأٌ. مَاذَا يَنْقُص؟' },
  missingFan: { en: 'The fan stands still. What is missing?', fr: 'L’hélice ne tourne pas. Que manque-t-il ?', ar: 'اَلْمِرْوَحَةُ لَا تَدُورُ. مَاذَا يَنْقُص؟' },
  missingBuzzer: { en: 'The buzzer is asleep. What is missing?', fr: 'Le buzzer dort. Que manque-t-il ?', ar: 'اَلطَّنَّانُ نَائِمٌ. مَاذَا يَنْقُص؟' },

  missing: { en: 'The missing part: {part}.', fr: 'La pièce qui manquait : {part}.', ar: 'الْقِطْعَةُ النَّاقِصَة: {part}.' },
  here: { en: 'Something is missing here.', fr: 'Ici, il manque quelque chose.', ar: 'هُنَا يَنْقُصُ شَيْء.' },
  belongs: { en: 'This belongs here: {part}.', fr: 'Ici, il faut : {part}.', ar: 'هُنَا نَضَعُ: {part}.' },
  useless: { en: 'This does not help here: {part}.', fr: 'Cette pièce n’aide pas ici : {part}.', ar: 'هٰذَا لَا يُفِيدُ هُنَا: {part}.' },
  turnThis: { en: 'Turn this one around.', fr: 'Tourne cette pièce.', ar: 'لِنُدِرْ هٰذِهِ الْقِطْعَة.' },
  clue: { en: 'Look at this row of the table.', fr: 'Regarde cette ligne du tableau.', ar: 'لِنَنْظُرْ إِلَى هٰذَا الصَّفِّ فِي الْجَدْوَل.' },
  odd: { en: 'In this row the lamp does something else.', fr: 'Sur cette ligne, la lampe fait autre chose.', ar: 'فِي هٰذَا الصَّفِّ يَفْعَلُ الْمِصْبَاحُ شَيْئًا آخَر.' },

  gate: { en: 'Door {name}', fr: 'Porte {name}', ar: 'بَابُ {name}' },
  gap: { en: 'Here a door is missing', fr: 'Ici, il manque une porte', ar: 'هُنَا يَنْقُصُ بَاب' },
  row: { en: 'Switches {switches}: lamp {lamp}', fr: 'Interrupteurs {switches} : lampe {lamp}', ar: 'الْمَفَاتِيحُ {switches}: الْمِصْبَاحُ {lamp}' },
  table: { en: 'Table', fr: 'Tableau', ar: 'الْجَدْوَل' },
  found: { en: '{count} of {all} found', fr: '{count} sur {all} trouvées', ar: 'وَجَدْنَا {count} مِنْ {all}' },
});

/** What a task asks for. It stands above the picture of the goal, and the voice says it. */
export const GOALS: Record<Exclude<TaskId, 'gap' | 'thing' | 'corner' | 'source'>, Phrase> = defineStrings('circuit.goal', {
  switch: { en: 'The switch turns the lamp on and off.', fr: 'L’interrupteur allume et éteint la lampe.', ar: 'اَلْمِفْتَاحُ يُشْعِلُ الْمِصْبَاحَ وَيُطْفِئُه.' },
  bell: { en: 'Press the button, and it buzzes.', fr: 'On appuie sur le bouton, et ça sonne.', ar: 'نَضْغَطُ عَلَى الزِّرِّ فَنَسْمَعُ الطَّنَّان.' },
  row: { en: 'Two lamps in a row shine softly.', fr: 'Deux lampes à la suite brillent faiblement.', ar: 'مِصْبَاحَانِ عَلَى التَّوَالِي: ضَوْءٌ خَافِت.' },
  side: { en: 'Both lamps shine brightly.', fr: 'Les deux lampes brillent fort.', ar: 'اَلْمِصْبَاحَانِ يُضِيئَانِ بِقُوَّة.' },
  flip: { en: 'One battery lies the wrong way round.', fr: 'Une pile est à l’envers.', ar: 'بَطَّارِيَّةٌ مَوْضُوعَةٌ بِالْعَكْس.' },
  arrow: { en: 'The current only flows with the arrow.', fr: 'Le courant passe seulement dans le sens de la flèche.', ar: 'يَمُرُّ التَّيَّارُ مَعَ السَّهْمِ فَقَط.' },
  both: { en: 'The lamp needs both switches.', fr: 'La lampe a besoin des deux interrupteurs.', ar: 'اَلْمِصْبَاحُ يَحْتَاجُ إِلَى الْمِفْتَاحَيْنِ مَعًا.' },
  either: { en: 'One switch is enough for the lamp.', fr: 'Un seul interrupteur suffit pour la lampe.', ar: 'مِفْتَاحٌ وَاحِدٌ يَكْفِي لِلْمِصْبَاح.' },
  fan: { en: 'The switch is only for the fan.', fr: 'L’interrupteur sert seulement à l’hélice.', ar: 'اَلْمِفْتَاحُ لِلْمِرْوَحَةِ وَحْدَهَا.' },
  main: { en: 'One switch for both lamps.', fr: 'Un interrupteur pour les deux lampes.', ar: 'مِفْتَاحٌ وَاحِدٌ لِلْمِصْبَاحَيْن.' },
  own: { en: 'Each lamp has its own switch.', fr: 'Chaque lampe a son interrupteur.', ar: 'لِكُلِّ مِصْبَاحٍ مِفْتَاحُه.' },
  stays: { en: 'Without one lamp, the other still shines.', fr: 'Sans l’une, l’autre lampe brille encore.', ar: 'نُزِيلُ مِصْبَاحًا فَيَبْقَى الْآخَرُ مُضِيئًا.' },
  equal: { en: 'Three lamps, all equally bright.', fr: 'Trois lampes qui brillent autant.', ar: 'ثَلَاثَةُ مَصَابِيحَ بِالضَّوْءِ نَفْسِه.' },
  soft: { en: 'Each lamp shines softly, also alone.', fr: 'Chaque lampe brille doucement, même seule.', ar: 'كُلُّ مِصْبَاحٍ ضَوْءُهُ خَافِتٌ، حَتَّى وَحْدَه.' },
});

export const PARTS: Record<Kind, Phrase> = defineStrings('circuit.part', {
  wire: { en: 'Straight wire', fr: 'Fil droit', ar: 'سِلْكٌ مُسْتَقِيم' },
  corner: { en: 'Bent wire', fr: 'Fil coudé', ar: 'سِلْكٌ مُنْحَنٍ' },
  tee: { en: 'Branching wire', fr: 'Fil à trois branches', ar: 'سِلْكٌ مُتَفَرِّع' },
  battery: { en: 'Battery', fr: 'Pile', ar: 'بَطَّارِيَّة' },
  lamp: { en: 'Lamp', fr: 'Lampe', ar: 'مِصْبَاح' },
  switch: { en: 'Switch', fr: 'Interrupteur', ar: 'مِفْتَاحٌ كَهْرَبَائِيّ' },
  push: { en: 'Push button', fr: 'Bouton-poussoir', ar: 'زِرُّ ضَغْط' },
  motor: { en: 'Motor with a fan', fr: 'Moteur avec hélice', ar: 'مُحَرِّكٌ بِمِرْوَحَة' },
  buzzer: { en: 'Buzzer', fr: 'Buzzer', ar: 'طَنَّان' },
  resistor: { en: 'Resistor', fr: 'Résistance', ar: 'مُقَاوَمَة' },
  led: { en: 'LED', fr: 'DEL', ar: 'ثُنَائِيٌّ ضَوْئِيّ' },
  spoon: { en: 'Metal spoon', fr: 'Cuillère en métal', ar: 'مِلْعَقَةٌ مَعْدِنِيَّة' },
  key: { en: 'Metal key', fr: 'Clé en métal', ar: 'مِفْتَاحُ بَابٍ مَعْدِنِيّ' },
  nail: { en: 'Iron nail', fr: 'Clou en fer', ar: 'مِسْمَارٌ حَدِيدِيّ' },
  clip: { en: 'Paper clip', fr: 'Trombone', ar: 'مِشْبَكُ وَرَق' },
  stick: { en: 'Wooden stick', fr: 'Bâton en bois', ar: 'عُودٌ خَشَبِيّ' },
  feather: { en: 'Feather', fr: 'Plume', ar: 'رِيشَة' },
  straw: { en: 'Paper straw', fr: 'Paille en papier', ar: 'مَصَّاصَةٌ وَرَقِيَّة' },
  eraser: { en: 'Eraser', fr: 'Gomme', ar: 'مِمْحَاة' },
});

/** What a door does, in one sentence. The voice says it when the door has found its place, and with the shown solution. */
export const RULES: Record<Gate, Phrase> = defineStrings('circuit.rule', {
  and: { en: 'The AND door opens when both signals come.', fr: 'La porte ET s’ouvre quand les deux signaux arrivent.', ar: 'بَابُ «وَ» يَنْفَتِحُ حِينَ تَصِلُ الْإِشَارَتَانِ مَعًا.' },
  or: { en: 'The OR door opens for one signal or for both.', fr: 'La porte OU s’ouvre dès qu’un signal arrive.', ar: 'بَابُ «أَوْ» تَكْفِيهِ إِشَارَةٌ وَاحِدَة.' },
  not: { en: 'The NOT door opens when no signal comes.', fr: 'La porte NON s’ouvre quand aucun signal n’arrive.', ar: 'بَابُ «نَفْي» يَنْفَتِحُ حِينَ لَا تَصِلُ أَيُّ إِشَارَة.' },
  xor: { en: 'The XOR door opens for one signal, but not for two.', fr: 'La porte OU EXCLUSIF s’ouvre pour un seul signal, pas pour deux.', ar: 'بَابُ «أَوْ حَصْرِيَّة» يَنْفَتِحُ لِإِشَارَةٍ وَاحِدَةٍ فَقَط.' },
  nand: { en: 'The NAND door only closes when both signals come.', fr: 'La porte NON-ET ne se ferme que si les deux signaux arrivent.', ar: 'بَابُ «نَفْيُ وَ» لَا يَنْغَلِقُ إِلَّا حِينَ تَصِلُ الْإِشَارَتَانِ مَعًا.' },
});

/** Short enough for the sign on a door. */
export const DOORS: Record<Gate, Phrase> = defineStrings('circuit.door', {
  and: { en: 'AND', fr: 'ET', ar: 'وَ' },
  or: { en: 'OR', fr: 'OU', ar: 'أَوْ' },
  not: { en: 'NOT', fr: 'NON', ar: 'نَفْي' },
  xor: { en: 'XOR', fr: 'OU EXCLUSIF', ar: 'أَوْ حَصْرِيَّة' },
  nand: { en: 'NAND', fr: 'NON-ET', ar: 'نَفْيُ وَ' },
});
