import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'meet-the-pieces', engineId: 'chess', group: 'strategy', preset: { mode: 'meet' },
    name: text('Meet the chess pieces', 'À la découverte des pièces d’échecs', 'لِنَتَعَرَّفْ عَلَى قِطَعِ الشِّطْرَنْج'),
    description: text(
      'One chess piece collects stars in as few moves as possible. That is how children learn how every piece moves, first alone, then around rocks and past guards. You choose the pieces.',
      'Une pièce d’échecs ramasse des étoiles en aussi peu de coups que possible. Les enfants apprennent ainsi le déplacement de chaque pièce, d’abord seule, puis entre des rochers et des gardiens. Vous choisissez les pièces.',
      'قطعة شطرنج تجمع النجوم بأقل عدد من الحركات. هكذا يتعلم الأطفال كيف تتحرك كل قطعة، وحدها أولًا، ثم بين الصخور والحراس. يمكنك اختيار القطع.',
    ),
  },
  {
    id: 'battle-of-pawns', engineId: 'chess', group: 'strategy', preset: { mode: 'pawns' },
    name: text('Battle of the pawns', 'La bataille des pions', 'مَعْرَكَةُ الْجُنُود'),
    description: text(
      'A first match with pawns only, later with kings as well: whoever brings a pawn to the other side first wins. Against a friend on the screen or between two children.',
      'Une première partie avec les pions seulement, puis avec les rois : qui amène un pion de l’autre côté en premier gagne. Contre un ami à l’écran ou entre deux enfants.',
      'مباراة أولى بالجنود فقط، ثم مع الملكين: يفوز من يوصل جنديًا إلى الجهة الأخرى أولًا. ضد صديق على الشاشة أو بين طفلين.',
    ),
  },
  {
    id: 'mate-in-one', engineId: 'chess', group: 'strategy', preset: { mode: 'mate' },
    name: text('Checkmate puzzles', 'Problèmes d’échec et mat', 'أَلْغَازُ كِشْ مَات'),
    description: text(
      'Find the one move that catches the king. On the first two levels in one move, on the third in two moves. For children who know how the pieces move. Can also be printed.',
      'Trouver le seul coup qui attrape le roi : en un coup aux deux premiers niveaux, en deux coups au troisième. Pour les enfants qui connaissent le déplacement des pièces. S’imprime aussi.',
      'إيجاد الحركة الوحيدة التي تمسك بالملك: بحركة واحدة في المستويين الأولين، وبحركتين في الثالث. للأطفال الذين يعرفون كيف تتحرك القطع. ويمكن طباعتها أيضًا.',
    ),
  },
  {
    id: 'chess', engineId: 'chess', group: 'strategy', preset: { mode: 'game' },
    name: text('Chess', 'Les échecs', 'الشِّطْرَنْج'),
    description: text(
      'The whole game with all its rules, against a friend on the screen or between two children. The board shows where each piece can go. On the first level the friend plays carelessly and says so before a big piece is lost.',
      'La partie complète avec toutes ses règles, contre un ami à l’écran ou entre deux enfants. Le plateau montre où chaque pièce peut aller. Au premier niveau, l’ami joue distraitement et prévient avant la perte d’une grande pièce.',
      'اللعبة كاملة بكل قواعدها، ضد صديق على الشاشة أو بين طفلين. تبيّن اللوحة إلى أين يمكن أن تذهب كل قطعة. في المستوى الأول يلعب الصديق بلا انتباه وينبّه قبل خسارة قطعة كبيرة.',
    ),
  },
];

export default templates;
