import type { StoredBlob } from '../storage/types.ts';
import { sha256, toBytes } from '../util/hash.ts';
import type { FileText } from './errors.ts';
import { imageSize, MAX_PIXELS } from './image-size.ts';
import { sniffMime } from './sniff.ts';
import { sanitizeSvg, type SvgProblem } from './svg-safe.ts';
import { decodeXml } from './xml.ts';

/** A file that is ready to be stored: its type is known, and nothing in it can run or load anything. */
export interface SafeFile extends StoredBlob {
  hash: string;
  width?: number;
  height?: number;
  /** What was taken out of an SVG, see `SvgResult`. */
  removed: string[];
}

export type FileProblem = SvgProblem | 'unknown-type' | 'too-many-pixels';
export type SafeFileResult = { ok: true; file: SafeFile } | { ok: false; reason: FileProblem };

/** What to tell the person who chose the file. */
export const FILE_PROBLEM_MESSAGES: Record<FileProblem, FileText> = {
  'unknown-type': {
    en: 'This type of file cannot be used. Use PNG, JPEG, WebP, GIF or SVG for pictures, MP3, M4A, OGG, WAV or WebM for sounds, MP4 or WebM for films, and Lottie for animations.',
    fr: 'Ce type de fichier ne peut pas être utilisé. Utilisez PNG, JPEG, WebP, GIF ou SVG pour les images, MP3, M4A, OGG, WAV ou WebM pour les sons, MP4 ou WebM pour les vidéos et Lottie pour les animations.',
    ar: 'لا يمكن استعمال هذا النوع من الملفات. استعمل PNG أو JPEG أو WebP أو GIF أو SVG للصور، وMP3 أو M4A أو OGG أو WAV أو WebM للأصوات، وMP4 أو WebM لمقاطع الفيديو، وLottie للرسوم المتحركة.',
  },
  'too-many-pixels': {
    en: 'This picture has too many pixels. Make it smaller, for example 2000 by 2000, and try again.',
    fr: 'Cette image a trop de pixels. Réduisez-la, par exemple à 2000 sur 2000, puis réessayez.',
    ar: 'أبعاد هذه الصورة كبيرة جدًا. صغّرها، مثلًا إلى 2000 × 2000، ثم حاول من جديد.',
  },
  'not-svg': {
    en: 'This is not an SVG picture.',
    fr: "Ce n'est pas une image SVG.",
    ar: 'هذه ليست صورة SVG.',
  },
  broken: {
    en: 'This picture is damaged and cannot be shown. Export it again and try once more.',
    fr: "Cette image est abîmée et ne peut pas s'afficher. Exportez-la de nouveau, puis réessayez.",
    ar: 'هذه الصورة تالفة ولا يمكن عرضها. صدّرها من جديد ثم حاول مرة أخرى.',
  },
  entities: {
    en: 'This picture contains declarations that could be used for an attack, so it cannot be used.',
    fr: "Cette image contient des déclarations qui pourraient servir à une attaque. Elle ne peut pas être utilisée.",
    ar: 'تحتوي هذه الصورة على تعريفات قد تُستعمل في هجوم، لذلك لا يمكن استعمالها.',
  },
  'too-big': {
    en: 'This picture file is too big. SVG pictures may have up to 20 MB.',
    fr: 'Ce fichier image est trop volumineux. Une image SVG peut avoir 20 Mo au maximum.',
    ar: 'ملف هذه الصورة كبير جدًا. الحد الأقصى لصور SVG هو 20 ميغابايت.',
  },
  'too-complex': {
    en: 'This picture has too many parts to be drawn quickly. Simplify it and try again.',
    fr: "Cette image contient trop d'éléments pour s'afficher rapidement. Simplifiez-la, puis réessayez.",
    ar: 'تحتوي هذه الصورة على أجزاء كثيرة يصعب رسمها بسرعة. بسّطها ثم حاول من جديد.',
  },
};

/** Judges a file from anywhere by its bytes, and cleans it when it is an SVG. Used for uploads and for imports. */
export async function makeSafeFile(input: Uint8Array): Promise<SafeFileResult> {
  const mime = sniffMime(input);
  if (!mime) return { ok: false, reason: 'unknown-type' };

  let bytes = toBytes(input);
  let removed: string[] = [];
  if (mime === 'image/svg+xml') {
    const text = decodeXml(bytes);
    const result = text === null ? ({ ok: false, reason: 'broken' } as const) : sanitizeSvg(text);
    if (!result.ok) return result;
    bytes = new TextEncoder().encode(result.svg);
    removed = result.removed;
  }

  const size = mime.startsWith('image/') ? imageSize(bytes, mime) : null;
  if (mime.startsWith('image/') && mime !== 'image/svg+xml') {
    if (!size) return { ok: false, reason: 'broken' };
    if (size.width * size.height > MAX_PIXELS) return { ok: false, reason: 'too-many-pixels' };
  }
  return { ok: true, file: { hash: await sha256(bytes), bytes, mime, ...size, removed } };
}
