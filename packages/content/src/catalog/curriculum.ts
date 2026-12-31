// A SAMPLE, written to show how a curriculum looks and how activities are linked to it. It is not
// the official Zero1 Education curriculum, and every entry says so with `sample: true`.
//
// An id is the way to its entry: sample, grade, term, unit, lesson, objective, competency. So the
// id alone tells the level and the parent. Activities point at objectives: never reuse an id.
import { CURRICULUM_LEVELS } from '@zero1/core';
import { text, type Text } from '../text.ts';
import type { CurriculumSeed } from './types.ts';

const TERM_1 = text('Term 1', 'Premier trimestre', 'الْفَصْلُ الْأَوَّل');
const TERM_2 = text('Term 2', 'Deuxième trimestre', 'الْفَصْلُ الثَّانِي');
const TERM_3 = text('Term 3', 'Troisième trimestre', 'الْفَصْلُ الثَّالِث');

const TITLES: Record<string, Text> = {
  sample: text(
    'Sample curriculum (not the official Zero1 Education curriculum)',
    'Exemple de programme (ce n’est pas le programme officiel de Zero1 Education)',
    'نَمُوذَجُ مِنْهَاجٍ (لَيْسَ الْمِنْهَاجَ الرَّسْمِيَّ لِمُؤَسَّسَةِ Zero1 Education)',
  ),

  'sample-kg1': text('Kindergarten 1', 'Maternelle 1 (petite section)', 'الرَّوْضَةُ الْأُولَى'),
  'sample-kg1-t1': TERM_1,
  'sample-kg1-t1-u1': text('All about me', 'Tout sur moi', 'كُلُّ شَيْءٍ عَنِّي'),
  'sample-kg1-t1-u1-l1': text('My body', 'Mon corps', 'جِسْمِي'),
  'sample-kg1-t1-u1-l1-o1': text(
    'Name and show the parts of the body: eyes, ears, nose, mouth, hands and feet',
    'Nommer et montrer les parties du corps : les yeux, les oreilles, le nez, la bouche, les mains et les pieds',
    'تَسْمِيَةُ أَجْزَاءِ الْجِسْمِ وَالْإِشَارَةُ إِلَيْهَا: الْعَيْنَانِ وَالْأُذُنَانِ وَالْأَنْفُ وَالْفَمُ وَالْيَدَانِ وَالْقَدَمَان',
  ),
  'sample-kg1-t1-u1-l2': text('How I feel', 'Ce que je ressens', 'بِمَ أَشْعُر؟'),
  'sample-kg1-t1-u1-l2-o1': text(
    'Recognise joy, sadness, anger and fear in a face, and name them',
    'Reconnaître et nommer la joie, la tristesse, la colère et la peur sur un visage',
    'التَّعَرُّفُ إِلَى مَشَاعِرِ الْفَرَحِ وَالْحُزْنِ وَالْغَضَبِ وَالْخَوْفِ مِنَ الْوُجُوهِ، وَتَسْمِيَتُهَا',
  ),
  'sample-kg1-t1-u1-l2-o1-c1': text(
    'Put feelings into words, and notice how others feel',
    'Mettre des mots sur ses émotions et remarquer celles des autres',
    'التَّعْبِيرُ عَنِ الْمَشَاعِرِ بِالْكَلِمَاتِ وَمُلَاحَظَةُ مَشَاعِرِ الْآخَرِين',
  ),
  'sample-kg1-t1-u1-l3': text('My day', 'Ma journée', 'يَوْمِي'),
  'sample-kg1-t1-u1-l3-o1': text(
    'Match things that are used together, such as soap and a towel',
    'Associer des objets que l’on utilise ensemble, comme le savon et la serviette',
    'رَبْطُ الْأَشْيَاءِ الَّتِي نَسْتَعْمِلُهَا مَعًا، مِثْلَ الصَّابُونِ وَالْمِنْشَفَة',
  ),
  'sample-kg1-t2': TERM_2,
  'sample-kg1-t2-u1': text('Colours and shapes', 'Couleurs et formes', 'أَلْوَانٌ وَأَشْكَال'),
  'sample-kg1-t2-u1-l1': text('Colours around me', 'Les couleurs autour de moi', 'الْأَلْوَانُ مِنْ حَوْلِي'),
  'sample-kg1-t2-u1-l1-o1': text(
    'Name the main colours and find them in the classroom',
    'Nommer les couleurs principales et les retrouver dans la classe',
    'تَسْمِيَةُ الْأَلْوَانِ الْأَسَاسِيَّةِ وَالْبَحْثُ عَنْهَا فِي غُرْفَةِ الصَّفّ',
  ),
  'sample-kg1-t2-u1-l2': text('Shapes and shadows', 'Formes et ombres', 'أَشْكَالٌ وَظِلَال'),
  'sample-kg1-t2-u1-l2-o1': text(
    'Recognise a circle, a square and a triangle',
    'Reconnaître le cercle, le carré et le triangle',
    'التَّعَرُّفُ إِلَى الدَّائِرَةِ وَالْمُرَبَّعِ وَالْمُثَلَّث',
  ),
  'sample-kg1-t2-u1-l2-o2': text('Match things with their shadows', 'Associer des objets à leur ombre', 'مُطَابَقَةُ الْأَشْيَاءِ مَعَ ظِلَالِهَا'),
  'sample-kg1-t3': TERM_3,
  'sample-kg1-t3-u1': text('One, two, three', 'Un, deux, trois', 'وَاحِدٌ، اِثْنَانِ، ثَلَاثَة'),
  'sample-kg1-t3-u1-l1': text('Counting small groups', 'Compter de petites collections', 'عَدُّ مَجْمُوعَاتٍ صَغِيرَة'),
  'sample-kg1-t3-u1-l1-o1': text(
    'Count up to five things, touching each one once',
    'Dénombrer jusqu’à cinq objets en touchant chacun une seule fois',
    'عَدُّ خَمْسَةِ أَشْيَاءَ عَلَى الْأَكْثَرِ مَعَ لَمْسِ كُلٍّ مِنْهَا مَرَّةً وَاحِدَة',
  ),
  'sample-kg1-t3-u1-l1-o2': text(
    'Bring as many things as asked, up to five',
    'Apporter le nombre d’objets demandé, jusqu’à cinq',
    'إِحْضَارُ الْعَدَدِ الْمَطْلُوبِ مِنَ الْأَشْيَاءِ، حَتَّى خَمْسَة',
  ),
  'sample-kg1-t3-u2': text('Hello, computer!', 'Bonjour l’ordinateur !', 'مَرْحَبًا أَيُّهَا الْحَاسُوب!'),
  'sample-kg1-t3-u2-l1': text('What is on the desk?', 'Qu’y a-t-il sur le bureau ?', 'مَاذَا عَلَى الْمَكْتَب؟'),
  'sample-kg1-t3-u2-l1-o1': text(
    'Name the computer, the mouse, the keyboard and the headphones',
    'Nommer l’ordinateur, la souris, le clavier et le casque audio',
    'تَسْمِيَةُ الْحَاسُوبِ وَالْفَأْرَةِ وَلَوْحَةِ الْمَفَاتِيحِ وَسَمَّاعَةِ الرَّأْس',
  ),
  'sample-kg1-t3-u2-l1-o2': text(
    'Move a picture to its place with a finger or the mouse',
    'Déplacer une image jusqu’à sa place avec le doigt ou la souris',
    'نَقْلُ صُورَةٍ إِلَى مَكَانِهَا بِالْإِصْبَعِ أَوْ بِالْفَأْرَة',
  ),

  'sample-kg2': text('Kindergarten 2', 'Maternelle 2 (moyenne section)', 'الرَّوْضَةُ الثَّانِيَة'),
  'sample-kg2-t1': TERM_1,
  'sample-kg2-t1-u1': text('Numbers up to ten', 'Les nombres jusqu’à dix', 'الْأَعْدَادُ حَتَّى عَشَرَة'),
  'sample-kg2-t1-u1-l1': text('How many are there?', 'Combien y en a-t-il ?', 'كَمْ عَدَدُهَا؟'),
  'sample-kg2-t1-u1-l1-o1': text(
    'Count up to ten things and say how many there are',
    'Dénombrer jusqu’à dix objets et dire combien il y en a',
    'عَدُّ عَشَرَةِ أَشْيَاءَ عَلَى الْأَكْثَرِ وَذِكْرُ عَدَدِهَا',
  ),
  'sample-kg2-t1-u1-l2': text('What numbers look like', 'À quoi ressemblent les nombres', 'كَيْفَ تُكْتَبُ الْأَعْدَاد'),
  'sample-kg2-t1-u1-l2-o1': text(
    'Recognise the written numbers from one to ten when they are named',
    'Reconnaître les nombres écrits de un à dix quand on les nomme',
    'التَّعَرُّفُ إِلَى الْأَعْدَادِ الْمَكْتُوبَةِ مِنْ وَاحِدٍ إِلَى عَشَرَةٍ عِنْدَ سَمَاعِ أَسْمَائِهَا',
  ),
  'sample-kg2-t1-u2': text('Listening and remembering', 'Écouter et mémoriser', 'الِاسْتِمَاعُ وَالتَّذَكُّر'),
  'sample-kg2-t1-u2-l1': text('What did we hear?', 'Qu’avons-nous entendu ?', 'مَاذَا سَمِعْنَا؟'),
  'sample-kg2-t1-u2-l1-o1': text(
    'Listen to a word and find its picture',
    'Écouter un mot et trouver son image',
    'الِاسْتِمَاعُ إِلَى كَلِمَةٍ وَإِيجَادُ صُورَتِهَا',
  ),
  'sample-kg2-t1-u2-l1-o2': text(
    'Recognise some musical instruments and name them',
    'Reconnaître quelques instruments de musique et les nommer',
    'التَّعَرُّفُ إِلَى بَعْضِ الْآلَاتِ الْمُوسِيقِيَّةِ وَتَسْمِيَتُهَا',
  ),
  'sample-kg2-t1-u2-l2': text('Find the pairs', 'Retrouver les paires', 'الْبَحْثُ عَنِ الصُّوَرِ الْمُتَشَابِهَة'),
  'sample-kg2-t1-u2-l2-o1': text(
    'Remember where pictures are and find the pairs',
    'Se rappeler la place des images et retrouver les paires',
    'تَذَكُّرُ أَمَاكِنِ الصُّوَرِ وَإِيجَادُ الْمُتَشَابِهِ مِنْهَا',
  ),
  'sample-kg2-t2': TERM_2,
  'sample-kg2-t2-u1': text('Sorting and patterns', 'Trier et continuer des suites', 'التَّصْنِيفُ وَالْأَنْمَاط'),
  'sample-kg2-t2-u1-l1': text('Things that belong together', 'Ce qui va ensemble', 'أَشْيَاءُ مِنَ الْمَجْمُوعَةِ نَفْسِهَا'),
  'sample-kg2-t2-u1-l1-o1': text(
    'Sort things by one property, such as their colour or the room they belong in',
    'Trier des objets selon un critère, comme la couleur ou la pièce où on les range',
    'تَصْنِيفُ الْأَشْيَاءِ بِحَسَبِ صِفَةٍ وَاحِدَةٍ، مِثْلَ لَوْنِهَا أَوِ الْغُرْفَةِ الَّتِي نَضَعُهَا فِيهَا',
  ),
  'sample-kg2-t2-u1-l1-o1-c1': text(
    'Explain why something belongs to a group',
    'Expliquer pourquoi un objet appartient à un groupe',
    'شَرْحُ سَبَبِ انْتِمَاءِ الشَّيْءِ إِلَى مَجْمُوعَة',
  ),
  'sample-kg2-t2-u1-l1-o2': text(
    'Tell fruit from vegetables, and say why both are good for us',
    'Distinguer les fruits des légumes et dire pourquoi ils sont bons pour nous',
    'التَّمْيِيزُ بَيْنَ الْفَوَاكِهِ وَالْخُضَارِ وَذِكْرُ فَوَائِدِهَا',
  ),
  'sample-kg2-t2-u1-l2': text('What comes next?', 'Qu’est-ce qui vient après ?', 'مَاذَا يَأْتِي بَعْدَ ذٰلِك؟'),
  'sample-kg2-t2-u1-l2-o1': text(
    'Continue a pattern in which two or three things take turns',
    'Continuer une suite où deux ou trois éléments alternent',
    'إِكْمَالُ نَمَطٍ يَتَنَاوَبُ فِيهِ شَيْئَانِ أَوْ ثَلَاثَةُ أَشْيَاء',
  ),
  'sample-kg2-t3': TERM_3,
  'sample-kg2-t3-u1': text('Meeting the letters', 'À la rencontre des lettres', 'لِقَاءٌ مَعَ الْحُرُوف'),
  'sample-kg2-t3-u1-l1': text('Letters have a name and a sound', 'Les lettres ont un nom et un son', 'لِكُلِّ حَرْفٍ اسْمٌ وَصَوْت'),
  'sample-kg2-t3-u1-l1-o1': text(
    'Recognise letters by their name and sound',
    'Reconnaître des lettres à leur nom et à leur son',
    'التَّعَرُّفُ إِلَى الْحُرُوفِ مِنْ أَسْمَائِهَا وَأَصْوَاتِهَا',
  ),
  'sample-kg2-t3-u2': text('Nature around us', 'La nature autour de nous', 'الطَّبِيعَةُ مِنْ حَوْلِنَا'),
  'sample-kg2-t3-u2-l1': text('Alive or not?', 'Vivant ou non ?', 'حَيٌّ أَمْ غَيْرُ حَيّ؟'),
  'sample-kg2-t3-u2-l1-o1': text(
    'Tell living things from things that are not alive',
    'Distinguer ce qui est vivant de ce qui ne l’est pas',
    'التَّمْيِيزُ بَيْنَ الْكَائِنَاتِ الْحَيَّةِ وَالْأَشْيَاءِ غَيْرِ الْحَيَّة',
  ),
  'sample-kg2-t3-u2-l2': text('Sun, rain and snow', 'Soleil, pluie et neige', 'شَمْسٌ وَمَطَرٌ وَثَلْج'),
  'sample-kg2-t3-u2-l2-o1': text(
    'Say what the weather is like and what we need when we go out',
    'Dire quel temps il fait et ce qu’il faut pour sortir',
    'وَصْفُ حَالَةِ الطَّقْسِ وَذِكْرُ مَا نَحْتَاجُ إِلَيْهِ عِنْدَ الْخُرُوج',
  ),

  'sample-kg3': text('Kindergarten 3', 'Maternelle 3 (grande section)', 'الرَّوْضَةُ الثَّالِثَة'),
  'sample-kg3-t1': TERM_1,
  'sample-kg3-t1-u1': text('From letters to words', 'Des lettres aux mots', 'مِنَ الْحُرُوفِ إِلَى الْكَلِمَات'),
  'sample-kg3-t1-u1-l1': text('My first words', 'Mes premiers mots', 'كَلِمَاتِي الْأُولَى'),
  'sample-kg3-t1-u1-l1-o1': text(
    'Read short, familiar words with the help of pictures',
    'Lire des mots courts et familiers à l’aide d’images',
    'قِرَاءَةُ كَلِمَاتٍ قَصِيرَةٍ مَأْلُوفَةٍ بِمُسَاعَدَةِ الصُّوَر',
  ),
  'sample-kg3-t1-u2': text('Putting groups together', 'Réunir des groupes', 'ضَمُّ الْمَجْمُوعَات'),
  'sample-kg3-t1-u2-l1': text('How many altogether?', 'Combien en tout ?', 'كَمِ الْمَجْمُوع؟'),
  'sample-kg3-t1-u2-l1-o1': text(
    'Put two groups together and find the total, up to ten',
    'Réunir deux groupes et trouver le total, jusqu’à dix',
    'ضَمُّ مَجْمُوعَتَيْنِ وَإِيجَادُ الْمَجْمُوعِ، حَتَّى عَشَرَة',
  ),
  'sample-kg3-t2': TERM_2,
  'sample-kg3-t2-u1': text('Out and about', 'En route', 'فِي الطَّرِيق'),
  'sample-kg3-t2-u1-l1': text('Safe on the road', 'En sécurité sur la route', 'السَّلَامَةُ عَلَى الطَّرِيق'),
  'sample-kg3-t2-u1-l1-o1': text(
    'Say what traffic lights, a stop sign and a helmet are for',
    'Dire à quoi servent le feu tricolore, le panneau stop et le casque',
    'ذِكْرُ فَائِدَةِ الْإِشَارَةِ الضَّوْئِيَّةِ وَإِشَارَةِ «قِفْ» وَالْخُوذَة',
  ),
  'sample-kg3-t2-u1-l1-o1-c1': text(
    'Cross the road safely with a grown-up',
    'Traverser la rue en sécurité avec un adulte',
    'عُبُورُ الشَّارِعِ بِأَمَانٍ مَعَ أَحَدِ الْكِبَار',
  ),
  'sample-kg3-t2-u1-l2': text('On land, on water, in the air', 'Sur terre, sur l’eau, dans les airs', 'بَرًّا وَبَحْرًا وَجَوًّا'),
  'sample-kg3-t2-u1-l2-o1': text(
    'Sort vehicles by where they travel',
    'Classer les véhicules selon l’endroit où ils circulent',
    'تَصْنِيفُ وَسَائِلِ النَّقْلِ بِحَسَبِ الْمَكَانِ الَّذِي تَنْتَقِلُ فِيه',
  ),
  'sample-kg3-t3': TERM_3,
  'sample-kg3-t3-u1': text('First steps in code', 'Premiers pas en code', 'خُطُوَاتٌ أُولَى فِي الْبَرْمَجَة'),
  'sample-kg3-t3-u1-l1': text('Step by step', 'Pas à pas', 'خُطْوَةً خُطْوَة'),
  'sample-kg3-t3-u1-l1-o1': text(
    'Put commands in the right order to lead a robot to its goal',
    'Mettre des commandes dans le bon ordre pour guider un robot jusqu’à son but',
    'تَرْتِيبُ الْأَوَامِرِ لِإِيصَالِ الرُّوبُوتِ إِلَى هَدَفِه',
  ),
  'sample-kg3-t3-u1-l1-o1-c1': text(
    'Break a task into small steps and say them in order',
    'Découper une tâche en petites étapes et les dire dans l’ordre',
    'تَقْسِيمُ الْمُهِمَّةِ إِلَى خُطُوَاتٍ صَغِيرَةٍ وَذِكْرُهَا بِالتَّرْتِيب',
  ),
  'sample-kg3-t3-u2': text('Little scientists', 'Petits scientifiques', 'عُلَمَاءُ صِغَار'),
  'sample-kg3-t3-u2-l1': text('Tools for discovering', 'Des outils pour découvrir', 'أَدَوَاتٌ لِلِاكْتِشَاف'),
  'sample-kg3-t3-u2-l1-o1': text(
    'Say what a magnifying glass, a thermometer and a telescope are for',
    'Dire à quoi servent la loupe, le thermomètre et le télescope',
    'ذِكْرُ فَائِدَةِ الْعَدَسَةِ الْمُكَبِّرَةِ وَمِيزَانِ الْحَرَارَةِ وَالتِّلِسْكُوب',
  ),

  'sample-g1': text('Grade 1', 'Primaire 1 (CP)', 'الصَّفُّ الْأَوَّل'),
  'sample-g1-t1': TERM_1,
  'sample-g1-t1-u1': text('Numbers up to twenty', 'Les nombres jusqu’à vingt', 'الْأَعْدَادُ حَتَّى عِشْرِين'),
  'sample-g1-t1-u1-l1': text('Ten and some more', 'Dix et encore un peu', 'عَشَرَةٌ وَأَكْثَر'),
  'sample-g1-t1-u1-l1-o1': text(
    'Count, read and compare numbers up to twenty',
    'Compter, lire et comparer les nombres jusqu’à vingt',
    'الْعَدُّ حَتَّى عِشْرِينَ، وَقِرَاءَةُ الْأَعْدَادِ وَالْمُقَارَنَةُ بَيْنَهَا',
  ),
  'sample-g1-t1-u1-l2': text('How many are left?', 'Combien en reste-t-il ?', 'كَمْ يَبْقَى؟'),
  'sample-g1-t1-u1-l2-o1': text(
    'Take some things away from a group of up to ten and say how many are left',
    'Enlever des objets d’un groupe de dix au plus et dire combien il en reste',
    'الطَّرْحُ مِنْ مَجْمُوعَةٍ لَا تَزِيدُ عَلَى عَشَرَةٍ وَذِكْرُ الْبَاقِي',
  ),
  'sample-g1-t1-u1-l2-o1-c1': text(
    'Solve small everyday problems by adding and taking away',
    'Résoudre de petits problèmes du quotidien en ajoutant et en enlevant',
    'حَلُّ مَسَائِلَ يَوْمِيَّةٍ بَسِيطَةٍ بِالْجَمْعِ وَالطَّرْح',
  ),
  'sample-g1-t2': TERM_2,
  'sample-g1-t2-u1': text('How a computer works', 'Comment fonctionne un ordinateur', 'كَيْفَ يَعْمَلُ الْحَاسُوب'),
  'sample-g1-t2-u1-l1': text('In and out', 'Entrée et sortie', 'الْإِدْخَالُ وَالْإِخْرَاج'),
  'sample-g1-t2-u1-l1-o1': text(
    'Tell input devices from output devices',
    'Distinguer les appareils d’entrée des appareils de sortie',
    'التَّمْيِيزُ بَيْنَ أَجْهِزَةِ الْإِدْخَالِ وَأَجْهِزَةِ الْإِخْرَاج',
  ),
  'sample-g1-t2-u2': text('Programming a robot', 'Programmer un robot', 'بَرْمَجَةُ الرُّوبُوت'),
  'sample-g1-t2-u2-l1': text('Left or right?', 'Gauche ou droite ?', 'يَسَارٌ أَمْ يَمِين؟'),
  'sample-g1-t2-u2-l1-o1': text(
    'Tell left from right, also from the robot’s point of view',
    'Distinguer la gauche de la droite, y compris du point de vue du robot',
    'التَّمْيِيزُ بَيْنَ الْيَسَارِ وَالْيَمِينِ، وَمِنْ مَنْظُورِ الرُّوبُوتِ أَيْضًا',
  ),
  'sample-g1-t2-u2-l2': text('The plan comes first', 'D’abord le plan', 'الْخُطَّةُ أَوَّلًا'),
  'sample-g1-t2-u2-l2-o1': text(
    'Plan the whole way before starting the robot',
    'Prévoir tout le trajet avant de faire partir le robot',
    'التَّخْطِيطُ لِلطَّرِيقِ كُلِّهِ قَبْلَ تَشْغِيلِ الرُّوبُوت',
  ),
  'sample-g1-t2-u2-l2-o1-c1': text(
    'Make a plan, try it, and change it when needed',
    'Faire un plan, l’essayer et le modifier si besoin',
    'وَضْعُ خُطَّةٍ وَتَجْرِيبُهَا وَتَعْدِيلُهَا عِنْدَ الْحَاجَة',
  ),
  'sample-g1-t3': TERM_3,
  'sample-g1-t3-u1': text('The world of animals', 'Le monde des animaux', 'عَالَمُ الْحَيَوَانَات'),
  'sample-g1-t3-u1-l1': text('Where do they live?', 'Où vivent-ils ?', 'أَيْنَ تَعِيش؟'),
  'sample-g1-t3-u1-l1-o1': text(
    'Match animals with the place where they live: farm, sea or savanna',
    'Associer des animaux à leur milieu de vie : la ferme, la mer ou la savane',
    'رَبْطُ الْحَيَوَانَاتِ بِالْمَكَانِ الَّذِي تَعِيشُ فِيهِ: الْمَزْرَعَةِ أَوِ الْبَحْرِ أَوِ السَّافَانَا',
  ),
  'sample-g1-t3-u1-l2': text('Fur, feathers, scales', 'Poils, plumes, écailles', 'فَرْوٌ وَرِيشٌ وَحَرَاشِف'),
  'sample-g1-t3-u1-l2-o1': text(
    'Group animals by what covers their body',
    'Classer des animaux selon ce qui couvre leur corps',
    'تَصْنِيفُ الْحَيَوَانَاتِ بِحَسَبِ مَا يُغَطِّي أَجْسَامَهَا',
  ),
  'sample-g1-t3-u2': text('Reading to discover', 'Lire pour découvrir', 'نَقْرَأُ لِنَكْتَشِف'),
  'sample-g1-t3-u2-l1': text('Words for a journey', 'Les mots du voyage', 'كَلِمَاتُ السَّفَر'),
  'sample-g1-t3-u2-l1-o1': text(
    'Read longer words without help and find the right picture',
    'Lire sans aide des mots plus longs et trouver la bonne image',
    'قِرَاءَةُ كَلِمَاتٍ أَطْوَلَ بِلَا مُسَاعَدَةٍ وَإِيجَادُ الصُّورَةِ الْمُنَاسِبَة',
  ),

  'sample-g2': text('Grade 2', 'Primaire 2 (CE1)', 'الصَّفُّ الثَّانِي'),
  'sample-g2-t1': TERM_1,
  'sample-g2-t1-u1': text('Better programs', 'De meilleurs programmes', 'بَرَامِجُ أَفْضَل'),
  'sample-g2-t1-u1-l1': text('Again and again', 'Encore et encore', 'مَرَّةً بَعْدَ مَرَّة'),
  'sample-g2-t1-u1-l1-o1': text(
    'Use a loop instead of giving the same command many times',
    'Utiliser une boucle au lieu de répéter la même commande',
    'اِسْتِعْمَالُ الْحَلْقَةِ بَدَلًا مِنْ تَكْرَارِ الْأَمْرِ نَفْسِه',
  ),
  'sample-g2-t1-u1-l2': text('Find the mistake', 'Trouver l’erreur', 'الْبَحْثُ عَنِ الْخَطَأ'),
  'sample-g2-t1-u1-l2-o1': text(
    'Follow a program step by step and find the command that does not fit',
    'Suivre un programme pas à pas et trouver la commande qui ne convient pas',
    'تَتَبُّعُ الْبَرْنَامَجِ خُطْوَةً خُطْوَةً وَإِيجَادُ الْأَمْرِ غَيْرِ الْمُنَاسِب',
  ),
  'sample-g2-t1-u1-l2-o2': text(
    'Correct a program and test it again',
    'Corriger un programme et le tester à nouveau',
    'تَصْحِيحُ الْبَرْنَامَجِ وَاخْتِبَارُهُ مِنْ جَدِيد',
  ),
  'sample-g2-t1-u1-l2-o2-c1': text(
    'Use a mistake as a clue, and try another way',
    'Se servir d’une erreur comme d’un indice et essayer autrement',
    'الِاسْتِفَادَةُ مِنَ الْخَطَأِ وَالْمُحَاوَلَةُ بِطَرِيقَةٍ أُخْرَى',
  ),
  'sample-g2-t1-u2': text('Numbers in everyday life', 'Les nombres au quotidien', 'الْأَعْدَادُ فِي حَيَاتِنَا'),
  'sample-g2-t1-u2-l1': text('At the shop', 'Au magasin', 'فِي الدُّكَّان'),
  'sample-g2-t1-u2-l1-o1': text(
    'Pay an exact price with the right number of coins',
    'Payer un prix exact avec le bon nombre de pièces',
    'دَفْعُ الثَّمَنِ الْمَطْلُوبِ بِالْعَدَدِ الصَّحِيحِ مِنَ الْقِطَعِ النَّقْدِيَّة',
  ),
  'sample-g2-t2': TERM_2,
  'sample-g2-t2-u1': text('Robots and electricity', 'Robots et électricité', 'الرُّوبُوتَاتُ وَالْكَهْرَبَاء'),
  'sample-g2-t2-u1-l1': text('Inside a robot', 'À l’intérieur d’un robot', 'فِي دَاخِلِ الرُّوبُوت'),
  'sample-g2-t2-u1-l1-o1': text(
    'Name the parts of a robot and say what each one does',
    'Nommer les pièces d’un robot et dire à quoi sert chacune',
    'تَسْمِيَةُ أَجْزَاءِ الرُّوبُوتِ وَذِكْرُ وَظِيفَةِ كُلٍّ مِنْهَا',
  ),
  'sample-g2-t2-u1-l2': text('What needs electricity?', 'Qu’est-ce qui a besoin d’électricité ?', 'مَا الَّذِي يَحْتَاجُ إِلَى الْكَهْرَبَاء؟'),
  'sample-g2-t2-u1-l2-o1': text(
    'Tell electric things from those that work by hand',
    'Distinguer les objets électriques de ceux qui fonctionnent à la main',
    'التَّمْيِيزُ بَيْنَ مَا يَعْمَلُ بِالْكَهْرَبَاءِ وَمَا يَعْمَلُ بِالْيَد',
  ),
  'sample-g2-t2-u2': text('Patterns and shapes', 'Suites et formes', 'أَنْمَاطٌ وَأَشْكَال'),
  'sample-g2-t2-u2-l1': text('What is the rule?', 'Quelle est la règle ?', 'مَا الْقَاعِدَة؟'),
  'sample-g2-t2-u2-l1-o1': text(
    'Find the rule of a longer pattern and fill the gap',
    'Trouver la règle d’une suite plus longue et la compléter',
    'اِكْتِشَافُ قَاعِدَةِ نَمَطٍ أَطْوَلَ وَإِكْمَالُه',
  ),
  'sample-g2-t2-u2-l1-o1-c1': text(
    'Explain a rule in your own words',
    'Expliquer une règle avec ses propres mots',
    'شَرْحُ الْقَاعِدَةِ بِأُسْلُوبٍ شَخْصِيّ',
  ),
  'sample-g2-t2-u2-l2': text('How many sides?', 'Combien de côtés ?', 'كَمْ ضِلْعًا؟'),
  'sample-g2-t2-u2-l2-o1': text(
    'Tell shapes apart by counting their sides',
    'Distinguer des formes en comptant leurs côtés',
    'التَّمْيِيزُ بَيْنَ الْأَشْكَالِ بِعَدِّ أَضْلَاعِهَا',
  ),
  'sample-g2-t3': TERM_3,
  'sample-g2-t3-u1': text('Safe online', 'En sécurité sur internet', 'الْأَمَانُ عَلَى الْإِنْتَرْنِت'),
  'sample-g2-t3-u1-l1': text('Secret, or fine to share?', 'Secret ou à partager ?', 'سِرٌّ أَمْ نُشَارِكُه؟'),
  'sample-g2-t3-u1-l1-o1': text(
    'Decide which information about yourself stays private',
    'Savoir quelles informations sur soi doivent rester privées',
    'تَحْدِيدُ الْمَعْلُومَاتِ الشَّخْصِيَّةِ الَّتِي تَبْقَى سِرِّيَّة',
  ),
  'sample-g2-t3-u1-l1-o2': text(
    'Explain why a password is a secret',
    'Expliquer pourquoi un mot de passe reste secret',
    'شَرْحُ سَبَبِ الْحِفَاظِ عَلَى سِرِّيَّةِ كَلِمَةِ السِّرّ',
  ),
  'sample-g2-t3-u1-l1-o2-c1': text(
    'Stop, think and ask a grown-up when something online feels strange',
    'S’arrêter, réfléchir et demander à un adulte quand quelque chose paraît étrange en ligne',
    'التَّوَقُّفُ وَالتَّفْكِيرُ وَسُؤَالُ أَحَدِ الْكِبَارِ عِنْدَ رُؤْيَةِ شَيْءٍ غَرِيبٍ عَلَى الْإِنْتَرْنِت',
  ),
  'sample-g2-t3-u2': text('Around the world', 'Autour du monde', 'حَوْلَ الْعَالَم'),
  'sample-g2-t3-u2-l1': text('Flags and famous places', 'Drapeaux et lieux célèbres', 'أَعْلَامٌ وَأَمَاكِنُ شَهِيرَة'),
  'sample-g2-t3-u2-l1-o1': text(
    'Recognise some countries by their flag',
    'Reconnaître quelques pays à leur drapeau',
    'التَّعَرُّفُ إِلَى بَعْضِ الْبُلْدَانِ مِنْ أَعْلَامِهَا',
  ),
  'sample-g2-t3-u2-l1-o2': text(
    'Link famous buildings with their country',
    'Associer des monuments célèbres à leur pays',
    'رَبْطُ الْمَعَالِمِ الشَّهِيرَةِ بِبُلْدَانِهَا',
  ),
};

const NOTES: Record<string, Text> = {
  sample: text(
    'This sample shows how activities are linked to learning objectives. Put your own curriculum in its place.',
    'Cet exemple montre comment relier les activités aux objectifs d’apprentissage. Mettez votre propre programme à sa place.',
    'يُبَيِّنُ هٰذَا النَّمُوذَجُ كَيْفَ نَرْبِطُ الْأَنْشِطَةَ بِأَهْدَافِ التَّعَلُّم. يُمْكِنُ وَضْعُ مِنْهَاجِ الْمَدْرَسَةِ مَكَانَه.',
  ),
  'sample-kg1': text('Age 3 to 4', 'De 3 à 4 ans', 'مِنْ ثَلَاثِ سَنَوَاتٍ إِلَى أَرْبَع'),
  'sample-kg2': text('Age 4 to 5', 'De 4 à 5 ans', 'مِنْ أَرْبَعِ سَنَوَاتٍ إِلَى خَمْس'),
  'sample-kg3': text('Age 5 to 6', 'De 5 à 6 ans', 'مِنْ خَمْسِ سَنَوَاتٍ إِلَى سِتّ'),
  'sample-g1': text('Age 6 to 7', 'De 6 à 7 ans', 'مِنْ سِتِّ سَنَوَاتٍ إِلَى سَبْع'),
  'sample-g2': text('Age 7 to 8', 'De 7 à 8 ans', 'مِنْ سَبْعِ سَنَوَاتٍ إِلَى ثَمَانٍ'),
};

export default Object.entries(TITLES).map(([id, title], place): CurriculumSeed => {
  const steps = id.split('-');
  // With room between the numbers a new entry is one change, and not one for everything behind it.
  return { id, parentId: steps.slice(0, -1).join('-') || null, level: CURRICULUM_LEVELS[steps.length - 1], title, notes: NOTES[id], order: 1000 * place, sample: true };
});
