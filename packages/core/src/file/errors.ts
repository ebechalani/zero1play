import type { LocalizedText } from '../lang.ts';

/** Texts of this folder exist in every language, like those made with `defineStrings`, which core cannot import. */
export type FileText = Required<LocalizedText>;

export type Zero1FileErrorCode = 'not-a-zero1-file' | 'damaged' | 'too-big' | 'unsafe' | 'newer-format' | 'empty';

/** What to tell the person who tried to open the file. */
export const FILE_ERROR_MESSAGES: Record<Zero1FileErrorCode, FileText> = {
  // Also shown for a pack where an activity is expected, and the other way round.
  'not-a-zero1-file': {
    en: 'This is not the right kind of file. Activities end in .zero1 and content packs in .zero1pack.',
    fr: "Ce n'est pas le bon type de fichier. Les fichiers d'activité se terminent par .zero1, les packs de contenu par .zero1pack.",
    // The marks keep the dot in front of the extension in right-to-left text.
    ar: 'هذا ليس النوع الصحيح من الملفات. تنتهي أسماء ملفات الأنشطة بـ \u200E.zero1\u200E وملفات حزم المحتوى بـ \u200E.zero1pack\u200E.',
  },
  damaged: {
    en: 'This file is damaged or incomplete. Please ask for a new copy.',
    fr: 'Ce fichier est abîmé ou incomplet. Demandez-en une nouvelle copie.',
    ar: 'هذا الملف تالف أو غير مكتمل. اطلب نسخة جديدة منه.',
  },
  // Also shown when somebody saves more than others could open.
  'too-big': {
    en: 'This is too big. Activities can have up to 100 MB of pictures and sounds, and content packs up to 500 MB.',
    fr: "C'est trop volumineux. Les activités peuvent contenir jusqu'à 100 Mo d'images et de sons, et les packs de contenu jusqu'à 500 Mo.",
    ar: 'هذا الحجم كبير جدًا. يمكن أن تحتوي الأنشطة على 100 ميغابايت من الصور والأصوات كحد أقصى، وحزم المحتوى على 500 ميغابايت.',
  },
  unsafe: {
    en: 'This file contains something that does not belong in a Zero1 file. It was not opened and nothing was added.',
    fr: "Ce fichier contient des éléments qui n'ont pas leur place dans un fichier Zero1. Il n'a pas été ouvert et rien n'a été ajouté.",
    ar: 'يحتوي هذا الملف على شيء لا مكان له في ملفات زيرو ون. لم يُفتح الملف ولم يُضَف منه أي شيء.',
  },
  'newer-format': {
    en: 'This file was made with a newer version of Zero1 Play. Update the app and open the file again.',
    fr: "Ce fichier a été créé avec une version plus récente de Zero1 Play. Mettez l'application à jour, puis ouvrez-le de nouveau.",
    ar: 'أُنشئ هذا الملف بإصدار أحدث من زيرو ون بلاي. حدّث التطبيق ثم افتح الملف من جديد.',
  },
  empty: {
    en: 'This file is empty. There is no activity in it.',
    fr: "Ce fichier est vide. Il ne contient aucune activité.",
    ar: 'هذا الملف فارغ، ولا يوجد فيه أي نشاط.',
  },
};

/** A file that cannot be opened or saved. Show `friendly` to people; `message` has the technical detail. */
export class Zero1FileError extends Error {
  readonly code: Zero1FileErrorCode;
  constructor(code: Zero1FileErrorCode, detail: string) {
    super(detail);
    this.name = 'Zero1FileError';
    this.code = code;
  }
  get friendly(): FileText {
    return FILE_ERROR_MESSAGES[this.code];
  }
}
