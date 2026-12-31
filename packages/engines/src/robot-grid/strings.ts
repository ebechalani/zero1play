import type { IconName } from '@zero1/art';
import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import type { NewBead } from './program.ts';
import type { StoneOrder } from './wheel.ts';
import type { Direction } from './world.ts';

/** What children hear, and read when words are shown. */
export const S = defineStrings('robot-grid', {
  goUp: { en: 'Up', fr: 'Haut', ar: 'إِلَى الْأَعْلَى' },
  goDown: { en: 'Down', fr: 'Bas', ar: 'إِلَى الْأَسْفَل' },
  goLeft: { en: 'Left', fr: 'Gauche', ar: 'إِلَى الْيَسَار' },
  goRight: { en: 'Right', fr: 'Droite', ar: 'إِلَى الْيَمِين' },
  forward: { en: 'Forward', fr: 'Avance', ar: 'إِلَى الْأَمَام' },
  turnLeft: { en: 'Turn left', fr: 'Tourne à gauche', ar: 'اِسْتَدِرْ يَسَارًا' },
  turnRight: { en: 'Turn right', fr: 'Tourne à droite', ar: 'اِسْتَدِرْ يَمِينًا' },
  repeat: { en: 'Repeat', fr: 'Répète', ar: 'كَرِّرْ' },
  /** To be read below the commands, where only one short word has room. */
  shortUp: { en: 'Up', fr: 'Haut', ar: 'أَعْلَى' },
  shortDown: { en: 'Down', fr: 'Bas', ar: 'أَسْفَل' },
  shortLeft: { en: 'Left', fr: 'Gauche', ar: 'يَسَارًا' },
  shortRight: { en: 'Right', fr: 'Droite', ar: 'يَمِينًا' },
  shortForward: { en: 'Forward', fr: 'Avance', ar: 'تَقَدَّمْ' },

  play: { en: 'Play', fr: 'Démarrer', ar: 'تَشْغِيل' },
  stop: { en: 'Stop', fr: 'Arrêter', ar: 'إِيقَاف' },
  step: { en: 'One step', fr: 'Un seul pas', ar: 'خُطْوَةٌ وَاحِدَة' },
  undo: { en: 'Undo', fr: 'Annuler', ar: 'تَرَاجُع' },
  clear: { en: 'Start again', fr: 'Recommencer', ar: 'مِنَ الْبِدَايَة' },
  takeOut: { en: 'Take out {bead}', fr: 'Retire la perle {bead}', ar: 'إِخْرَاج: {bead}' },

  program: { en: 'Program, {used} of {room} places used', fr: 'Programme, places prises : {used} sur {room}', ar: 'اَلْبَرْنَامَجُ، الْأَمَاكِنُ الْمُسْتَعْمَلَة: {used} مِنْ {room}' },
  shelf: { en: 'The commands', fr: 'Les commandes', ar: 'اَلْأَوَامِر' },
  /** Read out after the name of a command or a bead. */
  howTo: {
    en: 'Press Enter to put a command on the string. To move a bead, press Enter, choose a place with the arrow keys or the Tab key and press Enter again. Delete takes it out, Escape puts it back.',
    fr: 'Appuie sur Entrée pour mettre une commande sur le fil. Pour déplacer une perle, appuie sur Entrée, choisis une place avec les flèches ou la touche Tab, puis appuie encore sur Entrée. Suppr la retire, Échap la remet à sa place.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَ أَمْرًا عَلَى الْخَيْط. لِنَقْلِ خَرَزَةٍ، نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ، ثُمَّ نَخْتَارُ مَكَانًا بِالْأَسْهُمِ أَوْ بِمِفْتَاحِ Tab، وَنَضْغَطُ مِفْتَاحَ الْإِدْخَالِ مَرَّةً أُخْرَى. مِفْتَاحُ Delete يُخْرِجُهَا، وَمِفْتَاحُ Escape يُعِيدُهَا إِلَى مَكَانِهَا.',
  },
  /** A bead with its number, for example "3. Forward". */
  bead: { en: '{n}. {bead}', fr: '{n}. {bead}', ar: '{n}. {bead}' },
  place: { en: 'Place {n}', fr: 'Place {n}', ar: 'اَلْمَكَانُ {n}' },
  inside: { en: 'Inside the ring', fr: 'Dans l’anneau', ar: 'دَاخِلَ الْحَلْقَة' },
  nextHere: { en: 'The next bead goes here', fr: 'La prochaine perle va ici', ar: 'اَلْخَرَزَةُ التَّالِيَةُ هُنَا' },

  removed: { en: '{bead} is out', fr: 'Perle retirée : {bead}', ar: 'خَرَجَ مِنَ الْبَرْنَامَج: {bead}' },
  cleared: { en: 'The string is empty', fr: 'Le fil est vide', ar: 'اَلْخَيْطُ فَارِغ' },
  full: { en: 'The string is full', fr: 'Le fil est plein', ar: 'اِمْتَلَأَ الْخَيْط' },
  empty: { en: 'First put a bead on the string', fr: 'Mets d’abord une perle sur le fil', ar: 'لِنَضَعْ خَرَزَةً عَلَى الْخَيْطِ أَوَّلًا' },
  walked: { en: 'Step {n}: {bead}. {cell}', fr: 'Pas {n} : {bead}. {cell}', ar: 'اَلْخُطْوَةُ {n}: {bead}. {cell}' },
  bumped: { en: 'Bump! At step {n}', fr: 'Boum ! Au pas {n}', ar: 'اِصْطَدَمَ عِنْدَ الْخُطْوَةِ {n}' },
  notThere: { en: 'Not there yet', fr: 'Pas encore au but', ar: 'لَمْ يَصِلْ بَعْد' },
  missing: { en: 'There is still something to pick up on the way', fr: 'Il reste quelque chose à ramasser en chemin', ar: 'بَقِيَ شَيْءٌ نَلْتَقِطُهُ فِي الطَّرِيق' },
  arrived: { en: 'We are there!', fr: 'On y est !', ar: 'وَصَلْنَا!' },
  hintBead: { en: 'Look at bead {n}', fr: 'Regarde la perle {n}', ar: 'لِنَنْظُرْ إِلَى الْخَرَزَةِ {n}' },
  hintNext: { en: 'Next: {bead}, place {n}', fr: 'Ensuite : {bead}, place {n}', ar: 'بَعْدَ ذٰلِك: {bead}، الْمَكَانُ {n}' },
  hintSwap: { en: 'Place {n}: {bead} fits better', fr: 'Place {n} : mets plutôt {bead}', ar: 'اَلْأَنْسَبُ لِلْمَكَانِ {n}: {bead}' },
  hintPlay: { en: 'Press play', fr: 'Touche le bouton vert', ar: 'لِنَضْغَطْ زِرَّ التَّشْغِيل' },

  /* Orders that are given, and the child shows where they lead. */
  orders: { en: 'The orders', fr: 'Les ordres', ar: 'اَلْأَوَامِر' },
  surprise: { en: 'Something is hidden at the end', fr: 'Une surprise est cachée au bout', ar: 'فِي النِّهَايَةِ مُفَاجَأَة' },
  anotherTile: { en: 'Try another tile', fr: 'Essaie une autre case', ar: 'لِنُجَرِّبْ مُرَبَّعًا آخَر' },
  hintOrder: { en: 'Now: {bead}', fr: 'Maintenant : {bead}', ar: 'اَلْآن: {bead}' },
  hintSoFar: { en: 'After {n} orders: {cell}', fr: 'Après {n} ordres : {cell}', ar: 'بَعْدَ الْأَمْرِ {n}: {cell}' },
  found: { en: 'Here it is!', fr: 'Trouvé !', ar: 'وَجَدْنَا الْمُفَاجَأَة!' },

  /* A wheel that goes round with a few orders. */
  stoneLeft: { en: 'If there is a stone in front, turn left', fr: 'S’il y a une pierre devant, tourne à gauche', ar: 'إِذَا كَانَ أَمَامَكَ حَجَرٌ، اِسْتَدِرْ يَسَارًا' },
  stoneRight: { en: 'If there is a stone in front, turn right', fr: 'S’il y a une pierre devant, tourne à droite', ar: 'إِذَا كَانَ أَمَامَكَ حَجَرٌ، اِسْتَدِرْ يَمِينًا' },
  wheel: { en: 'The wheel', fr: 'La roue', ar: 'اَلْعَجَلَة' },
  untilThere: { en: 'The wheel turns until we are there', fr: 'La roue tourne jusqu’au but', ar: 'تَدُورُ الْعَجَلَةُ حَتَّى نَصِل' },
  more: { en: 'One turn more', fr: 'Un tour de plus', ar: 'دَوْرَةٌ أُخْرَى' },
  less: { en: 'One turn less', fr: 'Un tour de moins', ar: 'أَقَلُّ بِدَوْرَة' },
  emptyWheel: { en: 'First put an order on the wheel', fr: 'Mets d’abord un ordre sur la roue', ar: 'لِنَضَعْ أَمْرًا عَلَى الْعَجَلَةِ أَوَّلًا' },
  noStone: { en: 'No stone here', fr: 'Pas de pierre ici', ar: 'لَا حَجَرَ هُنَا' },
  endless: { en: 'Now we go round and round for ever!', fr: 'On tourne en rond sans fin !', ar: 'نَدُورُ وَنَدُورُ بِلَا نِهَايَة!' },
  hintTimes: { en: 'Look at the number in the middle', fr: 'Regarde le nombre au milieu', ar: 'لِنَنْظُرْ إِلَى الْعَدَدِ فِي الْوَسَط' },
  wheelHowTo: {
    en: 'Press Enter to put an order on the wheel. To move it, press Enter, choose a place with the arrow keys and press Enter again. Delete takes it off, Escape puts it back.',
    fr: 'Appuie sur Entrée pour mettre un ordre sur la roue. Pour le déplacer, appuie sur Entrée, choisis une place avec les flèches, puis appuie encore sur Entrée. Suppr le retire, Échap le remet à sa place.',
    ar: 'نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ لِنَضَعَ أَمْرًا عَلَى الْعَجَلَة. لِنَقْلِهِ نَضْغَطُ مِفْتَاحَ الْإِدْخَالِ، ثُمَّ نَخْتَارُ مَكَانًا بِالْأَسْهُمِ، وَنَضْغَطُ مِفْتَاحَ الْإِدْخَالِ مَرَّةً أُخْرَى. مِفْتَاحُ Delete يُزِيلُهُ، وَمِفْتَاحُ Escape يُعِيدُهُ إِلَى مَكَانِه.',
  },

  cell: { en: 'column {x}, row {y}', fr: 'colonne {x}, ligne {y}', ar: 'اَلْعَمُودُ {x}، الصَّفُّ {y}' },
  map: { en: 'Map, {cols} columns and {rows} rows', fr: 'Carte, {cols} colonnes et {rows} lignes', ar: 'خَرِيطَةٌ، عَدَدُ الْأَعْمِدَةِ {cols} وَعَدَدُ الصُّفُوفِ {rows}' },
  robotAt: { en: 'The robot is at {cell}', fr: 'Le robot est ici : {cell}', ar: 'اَلرُّوبُوت: {cell}' },
  /** Somebody else walks there, for example a tractor. */
  figureAt: { en: '{name}: {cell}', fr: '{name} : {cell}', ar: '{name}: {cell}' },
  looking: { en: 'Looking {direction}', fr: 'Direction : {direction}', ar: 'اَلِاتِّجَاه: {direction}' },
  goalAt: { en: 'The goal is at {cell}', fr: 'Le but est ici : {cell}', ar: 'اَلْهَدَف: {cell}' },
  wallsAt: { en: 'Obstacles: {cells}', fr: 'Obstacles : {cells}', ar: 'اَلْعَوَائِق: {cells}' },
  itemsAt: { en: 'To pick up: {cells}', fr: 'À ramasser : {cells}', ar: 'لِلِالْتِقَاط: {cells}' },
  up: { en: 'up', fr: 'vers le haut', ar: 'إِلَى الْأَعْلَى' },
  down: { en: 'down', fr: 'vers le bas', ar: 'إِلَى الْأَسْفَل' },
  left: { en: 'to the left', fr: 'à gauche', ar: 'إِلَى الْيَسَار' },
  right: { en: 'to the right', fr: 'à droite', ar: 'إِلَى الْيَمِين' },
});

/** What a ring says. `{count}` is how often it repeats. */
export const TIMES_OF = definePlural('robot-grid.times', {
  en: { one: 'Repeat {count} time', other: 'Repeat {count} times' },
  fr: { one: 'Répète {count} fois', other: 'Répète {count} fois' },
  ar: { two: 'كَرِّرْ مَرَّتَيْن', few: 'كَرِّرْ {count} مَرَّات', other: 'كَرِّرْ {count} مَرَّة' },
});

export const DIRECTION_NAMES: Record<Direction, Phrase> = { up: S.up, down: S.down, left: S.left, right: S.right };

/** Commands keep their picture and colour on the shelf, on the string and on paper. None of them is mirrored in Arabic. */
export const COMMANDS: Record<NewBead | StoneOrder, { name: Phrase; short: Phrase; icon: IconName; paint: ToyColor }> = {
  'go-up': { name: S.goUp, short: S.shortUp, icon: 'arrow-up', paint: 'blue' },
  'go-down': { name: S.goDown, short: S.shortDown, icon: 'arrow-down', paint: 'leaf' },
  'go-left': { name: S.goLeft, short: S.shortLeft, icon: 'arrow-left', paint: 'turquoise' },
  'go-right': { name: S.goRight, short: S.shortRight, icon: 'arrow-right', paint: 'orange' },
  forward: { name: S.forward, short: S.shortForward, icon: 'step-forward', paint: 'blue' },
  'turn-left': { name: S.turnLeft, short: S.shortLeft, icon: 'turn-left', paint: 'turquoise' },
  'turn-right': { name: S.turnRight, short: S.shortRight, icon: 'turn-right', paint: 'orange' },
  repeat: { name: S.repeat, short: S.repeat, icon: 'repeat', paint: 'purple' },
  // The same colours as turning without a condition. The stone in their picture makes the difference.
  'stone-left': { name: S.stoneLeft, short: S.shortLeft, icon: 'turn-left', paint: 'turquoise' },
  'stone-right': { name: S.stoneRight, short: S.shortRight, icon: 'turn-right', paint: 'orange' },
};
