// What children practise. Each skill says what a child can do afterwards, so that a teacher
// can tell from the progress page what to do next. The order inside a world goes from
// first steps to harder things.
import type { WorldId } from '@zero1/core';
import { text, type Text } from '../text.ts';
import type { SkillSeed } from './types.ts';

const SKILLS: Record<WorldId, Record<string, Text>> = {
  'computer-island': {
    'computer-parts': text('Name the parts of a computer', "Nommer les parties d'un ordinateur", 'تَسْمِيَةُ أَجْزَاءِ الْحَاسُوب'),
    'mouse-click': text('Click and tap precisely', 'Cliquer et toucher avec précision', 'النَّقْرُ وَاللَّمْسُ بِدِقَّة'),
    'mouse-drag': text('Drag and drop', 'Glisser et déposer', 'السَّحْبُ وَالْإِفْلَات'),
    'device-care': text('Take good care of a device', "Prendre soin d'un appareil", 'الْعِنَايَةُ بِالْأَجْهِزَة'),
    'input-output': text('Tell input from output devices', "Distinguer les appareils d'entrée et de sortie", 'التَّمْيِيزُ بَيْنَ أَجْهِزَةِ الْإِدْخَالِ وَأَجْهِزَةِ الْإِخْرَاج'),
  },
  'number-kingdom': {
    'count-to-5': text('Count to 5', "Compter jusqu'à 5", 'الْعَدُّ حَتَّى خَمْسَة'),
    'number-recognition': text('Recognise numbers', 'Reconnaître les nombres', 'التَّعَرُّفُ إِلَى الْأَعْدَاد'),
    'count-to-10': text('Count to 10', "Compter jusqu'à 10", 'الْعَدُّ حَتَّى عَشَرَة'),
    'compare-quantities': text('Tell more, fewer and the same', 'Comparer : plus, moins, autant', 'الْمُقَارَنَةُ: أَكْثَرُ، أَقَلُّ، يُسَاوِي'),
    'count-to-20': text('Count to 20', "Compter jusqu'à 20", 'الْعَدُّ حَتَّى عِشْرِين'),
    'number-order': text('Put numbers in order', "Ranger les nombres dans l'ordre", 'تَرْتِيبُ الْأَعْدَاد'),
    'addition-to-10': text('Add within 10', "Additionner jusqu'à 10", 'الْجَمْعُ حَتَّى عَشَرَة'),
    'subtraction-to-10': text('Subtract within 10', "Soustraire jusqu'à 10", 'الطَّرْحُ حَتَّى عَشَرَة'),
  },
  'letter-forest': {
    'listening-vocabulary': text('Understand spoken words', 'Comprendre des mots entendus', 'فَهْمُ الْكَلِمَاتِ الْمَسْمُوعَة'),
    'letter-recognition': text('Recognise letters', 'Reconnaître les lettres', 'التَّعَرُّفُ إِلَى الْحُرُوف'),
    'first-sounds': text('Hear the first sound of a word', "Entendre le premier son d'un mot", 'تَمْيِيزُ الصَّوْتِ الْأَوَّلِ فِي الْكَلِمَة'),
    'reading-words': text('Read first words', 'Lire ses premiers mots', 'قِرَاءَةُ الْكَلِمَاتِ الْأُولَى'),
  },
  'logic-lab': {
    'matching': text('Find what belongs together', 'Trouver ce qui va ensemble', 'رَبْطُ الْأَشْيَاءِ الْمُتَنَاسِبَة'),
    'shapes': text('Recognise shapes', 'Reconnaître les formes', 'التَّعَرُّفُ إِلَى الْأَشْكَال'),
    'visual-memory': text('Remember pictures and places', 'Mémoriser des images et leur place', 'تَذَكُّرُ الصُّوَرِ وَأَمَاكِنِهَا'),
    'sort-by-attribute': text('Sort by a common feature', 'Trier selon un point commun', 'التَّصْنِيفُ بِحَسَبِ صِفَةٍ مُشْتَرَكَة'),
    'patterns-ab': text('Continue simple patterns', 'Continuer des suites simples', 'إِكْمَالُ أَنْمَاطٍ بَسِيطَة'),
    'patterns-complex': text('Solve longer patterns', 'Compléter des suites plus longues', 'حَلُّ أَنْمَاطٍ أَطْوَل'),
  },
  'code-planet': {
    'sequencing-commands': text('Put commands in the right order', 'Mettre des commandes dans le bon ordre', 'تَرْتِيبُ الْأَوَامِرِ تَرْتِيبًا صَحِيحًا'),
    'left-right': text('Turn left and right', 'Tourner à gauche et à droite', 'الِانْعِطَافُ يَمِينًا وَيَسَارًا'),
    'plan-a-path': text('Plan a way around obstacles', 'Prévoir un chemin entre les obstacles', 'التَّخْطِيطُ لِطَرِيقٍ بَيْنَ الْعَوَائِق'),
    'loops': text('Repeat commands with a loop', 'Répéter des commandes avec une boucle', 'اِسْتِعْمَالُ الْحَلَقَاتِ لِتَكْرَارِ الْأَوَامِر'),
    'debugging': text('Find and fix mistakes in a program', "Trouver et corriger les erreurs d'un programme", 'اِكْتِشَافُ أَخْطَاءِ الْبَرْنَامَجِ وَإِصْلَاحُهَا'),
  },
  'science-valley': {
    'body-parts': text('Name the parts of the body', 'Nommer les parties du corps', 'تَسْمِيَةُ أَجْزَاءِ الْجِسْم'),
    'five-senses': text('Know the five senses', 'Connaître les cinq sens', 'مَعْرِفَةُ الْحَوَاسِّ الْخَمْس'),
    'weather': text('Describe the weather', "Décrire le temps qu'il fait", 'وَصْفُ الطَّقْس'),
    'living-things': text('Tell living from non-living things', 'Distinguer le vivant du non-vivant', 'التَّمْيِيزُ بَيْنَ الْحَيِّ وَغَيْرِ الْحَيّ'),
    'plant-growth': text('Know how a plant grows', 'Savoir comment pousse une plante', 'مَعْرِفَةُ كَيْفِيَّةِ نُمُوِّ النَّبَات'),
    'animal-habitats': text('Know where animals live', 'Savoir où vivent les animaux', 'مَعْرِفَةُ أَمَاكِنِ عَيْشِ الْحَيَوَانَات'),
    'animal-features': text('Compare the bodies of animals', 'Comparer le corps des animaux', 'الْمُقَارَنَةُ بَيْنَ أَجْسَامِ الْحَيَوَانَات'),
    'science-tools': text('Know the tools of scientists', 'Connaître les outils des scientifiques', 'مَعْرِفَةُ أَدَوَاتِ الْعُلَمَاء'),
  },
  'creative-studio': {
    'colours': text('Name colours', 'Nommer les couleurs', 'تَسْمِيَةُ الْأَلْوَان'),
    'mixing-colours': text('Mix colours', 'Mélanger les couleurs', 'مَزْجُ الْأَلْوَان'),
    'music-instruments': text('Recognise musical instruments', 'Reconnaître les instruments de musique', 'التَّعَرُّفُ إِلَى الْآلَاتِ الْمُوسِيقِيَّة'),
    'sounds-around-us': text('Recognise sounds', 'Reconnaître des bruits', 'تَمْيِيزُ الْأَصْوَات'),
  },
  'discovery-world': {
    'transport': text('Know how people travel', 'Connaître les moyens de transport', 'مَعْرِفَةُ وَسَائِلِ النَّقْل'),
    'famous-places': text('Recognise famous places', 'Reconnaître des lieux célèbres', 'التَّعَرُّفُ إِلَى أَمَاكِنَ شَهِيرَة'),
    'countries': text('Know countries and their flags', 'Connaître des pays et leurs drapeaux', 'مَعْرِفَةُ الْبُلْدَانِ وَأَعْلَامِهَا'),
    'maps': text('Use a map and a compass', 'Utiliser une carte et une boussole', 'اِسْتِعْمَالُ الْخَرِيطَةِ وَالْبَوْصَلَة'),
  },
  'life-city': {
    'daily-life': text('Know everyday things and habits', 'Connaître les objets et les gestes du quotidien', 'مَعْرِفَةُ أَشْيَاءِ الْحَيَاةِ الْيَوْمِيَّةِ وَعَادَاتِهَا'),
    'feelings': text('Recognise and name feelings', 'Reconnaître et nommer les émotions', 'التَّعَرُّفُ إِلَى الْمَشَاعِرِ وَتَسْمِيَتُهَا'),
    'healthy-food': text('Choose healthy food', 'Choisir des aliments sains', 'اِخْتِيَارُ الطَّعَامِ الصِّحِّيّ'),
    'road-safety': text('Stay safe on the road', 'Faire attention sur la route', 'السَّلَامَةُ عَلَى الطَّرِيق'),
    'money': text('Pay with coins', 'Payer avec des pièces', 'الدَّفْعُ بِالْقِطَعِ النَّقْدِيَّة'),
  },
  'robotics-factory': {
    'robot-parts': text('Name the parts of a robot', "Nommer les pièces d'un robot", 'تَسْمِيَةُ أَجْزَاءِ الرُّوبُوت'),
    'electricity': text('Know what needs electricity', "Savoir ce qui a besoin d'électricité", 'مَعْرِفَةُ مَا يَحْتَاجُ إِلَى الْكَهْرَبَاء'),
    'robot-senses': text('Know how robots notice things', 'Savoir comment un robot perçoit le monde', 'مَعْرِفَةُ حَوَاسِّ الرُّوبُوت'),
  },
  'digital-heroes': {
    'online-safety': text('Know the words of online safety', 'Connaître les mots de la sécurité en ligne', 'مَعْرِفَةُ كَلِمَاتِ الْأَمَانِ عَلَى الْإِنْتَرْنِت'),
    'private-information': text('Keep private information private', 'Garder ses informations privées', 'الْحِفَاظُ عَلَى سِرِّيَّةِ الْمَعْلُومَاتِ الْخَاصَّة'),
    'strong-passwords': text('Know what makes a password strong', "Savoir ce qui rend un mot de passe solide", 'مَعْرِفَةُ مَا يَجْعَلُ كَلِمَةَ السِّرِّ قَوِيَّة'),
  },
  'my-classroom': {
    'school-things': text('Name the things in the classroom', 'Nommer les objets de la classe', 'تَسْمِيَةُ أَشْيَاءِ الصَّفّ'),
  },
};

export default Object.entries(SKILLS).flatMap(([worldId, skills]) =>
  Object.entries(skills).map(([id, name]): SkillSeed => ({ id, name, worldId })),
);
