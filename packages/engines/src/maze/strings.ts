import type { IconName } from '@zero1/art';
import { defineStrings, type Phrase } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import type { Order } from './maze.ts';

export const S = defineStrings('maze', {
  /* What the buttons say. */
  forward: { en: 'Forward', fr: 'Avance', ar: 'إِلَى الْأَمَام' },
  turnLeft: { en: 'Turn left', fr: 'Tourne à gauche', ar: 'إِلَى الْيَسَار' },
  turnRight: { en: 'Turn right', fr: 'Tourne à droite', ar: 'إِلَى الْيَمِين' },
  lantern: { en: 'Lantern', fr: 'Lanterne', ar: 'اَلْفَانُوس' },
  lanternWaits: { en: 'A few more steps, then the lantern shines again.', fr: 'Encore quelques pas, et la lanterne brillera de nouveau.', ar: 'بِضْعُ خُطُوَاتٍ أُخْرَى، ثُمَّ يُضِيءُ الْفَانُوسُ مِنْ جَدِيد.' },

  /* What the game says when something cannot be seen by everybody. */
  gateShut: { en: 'First let’s collect everything!', fr: 'Ramassons d’abord tout !', ar: 'لِنَجْمَعْ كُلَّ شَيْءٍ أَوَّلًا!' },
  gateOpen: { en: 'The gate is open!', fr: 'La barrière est ouverte !', ar: 'اِنْفَتَحَتِ الْبَوَّابَة!' },

  /** Said with a hint. */
  follow: { en: 'Follow the dots!', fr: 'Suis les points !', ar: 'لِنَتْبَعِ النِّقَاط!' },

  /* For screen readers. */
  maze: { en: 'Maze, {cols} places across and {rows} down', fr: 'Labyrinthe, {cols} cases en largeur et {rows} en hauteur', ar: 'مَتَاهَةٌ، عَرْضُهَا {cols} وَطُولُهَا {rows}' },
  keys: { en: 'Walk with the arrow keys', fr: 'Déplace-toi avec les flèches', ar: 'نَمْشِي بِمَفَاتِيحِ الْأَسْهُم' },
  keysTurn: { en: 'Up arrow: forward. Left and right arrows: turn.', fr: 'Flèche du haut : avancer. Flèches gauche et droite : tourner.', ar: 'اَلسَّهْمُ الْأَعْلَى: إِلَى الْأَمَام. اَلسَّهْمَانِ الْأَيْسَرُ وَالْأَيْمَنُ: اَلِاسْتِدَارَة.' },
  friendAt: { en: 'We are at {place}', fr: 'Nous sommes ici : {place}', ar: 'نَحْنُ هُنَا: {place}' },
  goalAt: { en: 'The goal is at {place}', fr: 'Le but est ici : {place}', ar: 'اَلْهَدَف: {place}' },
  itemsAt: { en: 'To collect: {places}', fr: 'À ramasser : {places}', ar: 'لِنَجْمَعْ: {places}' },
  place: { en: 'column {x}, row {y}', fr: 'colonne {x}, ligne {y}', ar: 'اَلْعَمُودُ {x}، الصَّفُّ {y}' },
  ways: { en: '{place}. Open: {ways}', fr: '{place}. Passages : {ways}', ar: '{place}. اَلْمَمَرَّات: {ways}' },
  looking: { en: 'Looking {way}', fr: 'Direction : {way}', ar: 'اَلِاتِّجَاه: {way}' },
  bump: { en: 'There is a wall', fr: 'Il y a un mur', ar: 'هُنَا جِدَار' },
  found: { en: 'Found! {n} to go', fr: 'Trouvé ! Il en reste {n}', ar: 'وَجَدْنَاهَا! بَقِيَ {n}' },
  arrived: { en: 'We are there!', fr: 'On y est !', ar: 'وَصَلْنَا!' },
  hintWay: { en: 'The next steps: {ways}', fr: 'Les prochains pas : {ways}', ar: 'اَلْخُطُوَاتُ التَّالِيَة: {ways}' },
  up: { en: 'up', fr: 'en haut', ar: 'إِلَى الْأَعْلَى' },
  right: { en: 'right', fr: 'à droite', ar: 'إِلَى الْيَمِين' },
  down: { en: 'down', fr: 'en bas', ar: 'إِلَى الْأَسْفَل' },
  left: { en: 'left', fr: 'à gauche', ar: 'إِلَى الْيَسَار' },

  /* On paper. */
  paper: { en: 'Draw the way through the maze. Stay away from the walls!', fr: 'Trace le chemin dans le labyrinthe, sans toucher les murs !', ar: 'نَرْسُمُ الطَّرِيقَ فِي الْمَتَاهَةِ دُونَ أَنْ نَلْمِسَ الْجُدْرَان.' },
  paperItems: { en: 'Collect everything, then draw the way to the goal.', fr: 'Ramasse tout, puis trace le chemin jusqu’au but.', ar: 'نَجْمَعُ كُلَّ شَيْءٍ، ثُمَّ نَرْسُمُ الطَّرِيقَ إِلَى الْهَدَف.' },
  paperTurns: { en: 'Draw the way. For every corner, draw in a circle which way we turn: left or right.', fr: 'Trace le chemin. Pour chaque virage, dessine dans un rond de quel côté on tourne : à gauche ou à droite.', ar: 'نَرْسُمُ الطَّرِيق. لِكُلِّ مُنْعَطَفٍ نَرْسُمُ فِي دَائِرَةٍ إِلَى أَيْنَ نَنْعَطِف: يَسَارًا أَوْ يَمِينًا.' },
});

/** The names of the headings on the screen: up, right, down, left. */
export const HEADING_NAMES: readonly Phrase[] = [S.up, S.right, S.down, S.left];

/** The same signs and colours as for the robot, so that whoever knows one game knows the other. They are not mirrored in Arabic. */
export const ORDERS: Record<Order, { name: Phrase; icon: IconName; color: ToyColor }> = {
  left: { name: S.turnLeft, icon: 'turn-left', color: 'turquoise' },
  forward: { name: S.forward, icon: 'step-forward', color: 'blue' },
  right: { name: S.turnRight, icon: 'turn-right', color: 'orange' },
};
