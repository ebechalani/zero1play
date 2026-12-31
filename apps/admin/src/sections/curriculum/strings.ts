import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.curriculum', {
  text: {
    en: 'What children learn, from the grade down to a single objective. Each game says in its editor which objectives it works on.',
    fr: 'Ce que les enfants apprennent, de la classe jusqu’à l’objectif. Les objectifs de chaque jeu se choisissent dans son éditeur.',
    ar: 'ما يتعلمه الأطفال، من الصف وصولًا إلى الهدف الواحد. وأهداف كل لعبة تُختار في محررها.',
  },
  find: { en: 'Find in the curriculum', fr: 'Chercher dans le programme', ar: 'البحث في المنهاج' },
  openAll: { en: 'Open all', fr: 'Tout ouvrir', ar: 'فتح الكل' },
  closeAll: { en: 'Close all', fr: 'Tout fermer', ar: 'إغلاق الكل' },
  empty: { en: 'No curriculum yet', fr: 'Pas encore de programme', ar: 'لا منهاج بعد' },
  emptyText: { en: 'Begin with its name. Grades, units and objectives follow below it.', fr: 'Commencez par son nom. Les classes, les unités et les objectifs viennent ensuite.', ar: 'ابدأ باسمه، ثم تأتي تحته الصفوف والوحدات والأهداف.' },

  // The sample
  sample: { en: 'Sample', fr: 'Exemple', ar: 'نموذج' },
  noSample: { en: 'Not a sample', fr: 'Pas un exemple', ar: 'ليس نموذجًا' },
  sampleText: {
    en: 'What is marked “Sample” only shows how a curriculum can look. It is not an official one, and teachers read that too.',
    fr: 'Ce qui porte la mention « Exemple » montre seulement à quoi peut ressembler un programme. Il n’est pas officiel, et les enseignants voient aussi cette mention.',
    ar: 'ما يحمل علامة "نموذج" يبيّن فقط كيف يمكن أن يبدو المنهاج. وهو غير رسمي، ويقرأ المعلمون ذلك أيضًا.',
  },
  adopt: { en: 'No longer a sample', fr: 'Ce n’est plus un exemple', ar: 'لم يعد نموذجًا' },
  adoptHint: { en: 'With everything below it', fr: 'Avec tout ce qui se trouve dessous', ar: 'مع كل ما تحته' },
  adopted: { en: '“{name}” is no longer a sample', fr: '« {name} » n’est plus un exemple', ar: 'لم يعد "{name}" نموذجًا' },

  // One entry
  edit: { en: 'Edit', fr: 'Modifier', ar: 'تعديل' },
  editOne: { en: 'Edit “{name}”', fr: 'Modifier « {name} »', ar: 'تعديل "{name}"' },
  moreFor: { en: 'More for “{name}”', fr: 'Autres actions pour « {name} »', ar: 'المزيد لـ"{name}"' },
  addBelow: { en: 'Add below', fr: 'Ajouter en dessous', ar: 'إضافة تحته' },
  addBelowOne: { en: 'Add below “{name}”', fr: 'Ajouter sous « {name} »', ar: 'إضافة تحت "{name}"' },
  kind: { en: 'Kind', fr: 'Type', ar: 'النوع' },
  notes: { en: 'Notes', fr: 'Notes', ar: 'ملاحظات' },
  addHelp: {
    en: 'Enter adds it, and the next one can follow. Cells and lines can be pasted.',
    fr: 'La touche Entrée l’ajoute, et vous pouvez passer au suivant. Vous pouvez coller des cellules ou des lignes.',
    ar: 'يضيفه مفتاح Enter، ثم يمكنك كتابة التالي. ويمكن لصق خلايا أو أسطر.',
  },
  noGame: { en: 'No game yet', fr: 'Aucun jeu', ar: 'لا لعبة بعد' },
  games: { en: 'Show the games', fr: 'Voir les jeux', ar: 'عرض الألعاب' },
  gamesFor: { en: 'Games for “{name}”', fr: 'Jeux pour « {name} »', ar: 'ألعاب "{name}"' },
  orderSaved: { en: 'The new order is saved', fr: 'Le nouvel ordre est enregistré', ar: 'حُفظ الترتيب الجديد' },
  lost: { en: 'Without a place', fr: 'Sans emplacement', ar: 'بلا مكان' },
  lostText: { en: 'What stood above these entries is gone. “Move” gives them a new place.', fr: 'Ce qui se trouvait au-dessus de ces éléments n’existe plus. « Déplacer » leur donne un nouvel emplacement.', ar: 'لم يعد ما كان فوق هذه العناصر موجودًا. "نقل" يعطيها مكانًا جديدًا.' },

  // Moving
  move: { en: 'Move', fr: 'Déplacer', ar: 'نقل' },
  moveOne: { en: 'Move “{name}”', fr: 'Déplacer « {name} »', ar: 'نقل "{name}"' },
  moveText: { en: 'Everything below it comes along.', fr: 'Tout ce qui se trouve dessous suit.', ar: 'ينتقل معه كل ما تحته.' },
  below: { en: 'Below', fr: 'Sous', ar: 'تحت' },
  noPlace: { en: 'There is no place for it yet. Add a curriculum first.', fr: 'Il n’y a pas encore d’emplacement pour cet élément. Ajoutez d’abord un programme.', ar: 'لا مكان لهذا العنصر بعد. أضف منهاجًا أولًا.' },
  position: { en: 'Position', fr: 'Position', ar: 'الموضع' },
  atStart: { en: 'At the beginning', fr: 'Au début', ar: 'في البداية' },
  after: { en: 'After “{name}”', fr: 'Après « {name} »', ar: 'بعد "{name}"' },
  moved: { en: '“{name}” is now below “{place}”', fr: '« {name} » est maintenant sous « {place} »', ar: 'أصبح "{name}" تحت "{place}"' },

  // Pasting
  paste: { en: 'Paste a list', fr: 'Coller une liste', ar: 'لصق قائمة' },
  pasteBelow: { en: 'It goes below “{name}”.', fr: 'Elle ira sous « {name} ».', ar: 'توضع تحت "{name}".' },
  cells: { en: 'Cells or lines', fr: 'Cellules ou lignes', ar: 'خلايا أو أسطر' },
  cellsHelp: {
    en: 'Copy them from your spreadsheet or document. Every column is a level. In a document, indented lines go below the line before.',
    fr: 'Copiez-les depuis votre tableur ou votre document. Chaque colonne est un niveau. Dans un document, les lignes en retrait vont sous la ligne précédente.',
    ar: 'انسخها من جدول البيانات أو من المستند. كل عمود مستوى. وفي المستند توضع الأسطر المزاحة تحت السطر الذي قبلها.',
  },
  columns: { en: 'What is in the columns?', fr: 'Que contiennent les colonnes ?', ar: 'ماذا في الأعمدة؟' },
  lines: { en: 'What are the lines?', fr: 'Que sont les lignes ?', ar: 'ماذا تمثّل الأسطر؟' },
  column: { en: 'Column {n}', fr: 'Colonne {n}', ar: 'العمود {n}' },
  depth: { en: 'Level {n}', fr: 'Niveau {n}', ar: 'المستوى {n}' },
  entry: { en: 'An entry', fr: 'Un élément', ar: 'عنصر' },
  sameEntry: { en: 'For the entry before it', fr: 'Pour l’élément précédent', ar: 'للعنصر الذي قبله' },
  leaveOut: { en: 'Leave out', fr: 'Ne pas reprendre', ar: 'تجاهله' },
  listLang: { en: 'Language of the list', fr: 'Langue de la liste', ar: 'لغة القائمة' },
  result: { en: 'How it will look', fr: 'Voici le résultat', ar: 'هكذا ستبدو' },
  resultText: { en: 'Here you see what comes out. Nothing is saved before you say so.', fr: 'Vous voyez ici ce que cela donne. Rien n’est enregistré sans votre accord.', ar: 'ترى هنا ما ينتج. ولا يُحفظ شيء قبل موافقتك.' },
  known: { en: 'Already there', fr: 'Existe déjà', ar: 'موجود' },
  completed: { en: 'Is completed', fr: 'Sera complété', ar: 'سيُكمَّل' },
  nothingNew: { en: 'All of this is there already.', fr: 'Tout cela existe déjà.', ar: 'كل هذا موجود مسبقًا.' },
  noColumn: { en: 'Choose what is in the columns.', fr: 'Choisissez ce que contiennent les colonnes.', ar: 'اختر ما في الأعمدة.' },
  tooMany: { en: 'At most {most} entries fit at once. Paste this list in parts.', fr: 'Il y a de la place pour {most} éléments à la fois. Collez cette liste en plusieurs parties.', ar: 'يمكن لصق {most} عنصر كحد أقصى في المرة الواحدة. الصق هذه القائمة على أجزاء.' },
  complete: { en: 'Complete the names', fr: 'Compléter les noms', ar: 'إكمال الأسماء' },
  completedAll: { en: 'The names are completed', fr: 'Les noms sont complétés', ar: 'اكتملت الأسماء' },
});

export const LEVELS = defineStrings('admin.curriculum.levels', {
  curriculum: { en: 'Curriculum', fr: 'Programme', ar: 'منهاج' },
  grade: { en: 'Grade', fr: 'Classe', ar: 'صف' },
  term: { en: 'Term', fr: 'Trimestre', ar: 'فصل' },
  unit: { en: 'Unit', fr: 'Unité', ar: 'وحدة' },
  lesson: { en: 'Lesson', fr: 'Leçon', ar: 'درس' },
  objective: { en: 'Objective', fr: 'Objectif', ar: 'هدف' },
  competency: { en: 'Competency', fr: 'Compétence', ar: 'كفاية' },
});

export const NEW = defineStrings('admin.curriculum.new', {
  curriculum: { en: 'New curriculum', fr: 'Nouveau programme', ar: 'منهاج جديد' },
  grade: { en: 'New grade', fr: 'Nouvelle classe', ar: 'صف جديد' },
  term: { en: 'New term', fr: 'Nouveau trimestre', ar: 'فصل جديد' },
  unit: { en: 'New unit', fr: 'Nouvelle unité', ar: 'وحدة جديدة' },
  lesson: { en: 'New lesson', fr: 'Nouvelle leçon', ar: 'درس جديد' },
  objective: { en: 'New objective', fr: 'Nouvel objectif', ar: 'هدف جديد' },
  competency: { en: 'New competency', fr: 'Nouvelle compétence', ar: 'كفاية جديدة' },
});

export const P = {
  add: definePlural('admin.curriculum.add', {
    en: { one: 'Add {count} entry', other: 'Add {count} entries' },
    fr: { one: 'Ajouter {count} élément', other: 'Ajouter {count} éléments' },
    ar: { zero: 'إضافة', one: 'إضافة عنصر واحد', two: 'إضافة عنصرين', few: 'إضافة {count} عناصر', many: 'إضافة {count} عنصرًا', other: 'إضافة {count} عنصر' },
  }),
  added: definePlural('admin.curriculum.added', {
    en: { one: '{count} entry is added', other: '{count} entries are added' },
    fr: { one: '{count} élément est ajouté', other: '{count} éléments sont ajoutés' },
    ar: { zero: 'لم يُضف شيء', one: 'أُضيف عنصر واحد', two: 'أُضيف عنصران', few: 'أُضيفت {count} عناصر', many: 'أُضيف {count} عنصرًا', other: 'أُضيف {count} عنصر' },
  }),
  found: definePlural('admin.curriculum.found', {
    en: { one: '{count} entry found', other: '{count} entries found' },
    fr: { one: '{count} élément trouvé', other: '{count} éléments trouvés' },
    ar: { zero: 'لا نتائج', one: 'وُجد عنصر واحد', two: 'وُجد عنصران', few: 'وُجدت {count} عناصر', many: 'وُجد {count} عنصرًا', other: 'وُجد {count} عنصر' },
  }),
  deleteBelow: definePlural('admin.curriculum.deleteBelow', {
    en: { one: 'The entry below it is deleted too.', other: 'The {count} entries below it are deleted too.' },
    fr: { one: 'L’élément qui se trouve dessous est supprimé aussi.', other: 'Les {count} éléments qui se trouvent dessous sont supprimés aussi.' },
    ar: { zero: '', one: 'يُحذف معه العنصر الذي تحته.', two: 'يُحذف معه العنصران اللذان تحته.', few: 'تُحذف معه {count} عناصر تحته.', many: 'يُحذف معه {count} عنصرًا تحته.', other: 'يُحذف معه {count} عنصر تحته.' },
  }),
  deleteLinks: definePlural('admin.curriculum.deleteLinks', {
    en: { one: 'One game works on this. It stays, and only loses the link:', other: '{count} games work on this. They stay, and only lose the link:' },
    fr: { one: 'Un jeu y est lié. Il reste, mais perd ce lien :', other: '{count} jeux y sont liés. Ils restent, mais perdent ce lien :' },
    ar: { zero: '', one: 'لعبة واحدة مرتبطة به. تبقى اللعبة وتفقد هذا الرابط فقط:', two: 'لعبتان مرتبطتان به. تبقيان وتفقدان هذا الرابط فقط:', few: '{count} ألعاب مرتبطة به. تبقى وتفقد هذا الرابط فقط:', many: '{count} لعبة مرتبطة به. تبقى وتفقد هذا الرابط فقط:', other: '{count} لعبة مرتبطة به. تبقى وتفقد هذا الرابط فقط:' },
  }),
};
