import { FILE_PROBLEM_MESSAGES, makeSafeFile } from '../file/safe-file.ts';
import type { FileRef } from '../schema/index.ts';
import type { Bytes } from '../util/hash.ts';
import { AdminError } from './types.ts';

/**
 * Makes an uploaded file safe to publish: judges the bytes instead of trusting the
 * name, cleans vector graphics, measures pictures, and names the result by its
 * content.
 */
export async function prepareUpload(original: Bytes, name: string): Promise<{ file: FileRef; bytes: Bytes; removed: string[] }> {
  const result = await makeSafeFile(original);
  if (!result.ok) throw new AdminError('invalid', FILE_PROBLEM_MESSAGES[result.reason].en, [result.reason]);
  const { hash, mime, bytes, width, height, removed } = result.file;
  return { bytes, removed, file: { hash, mime, bytes: bytes.length, name: name.slice(0, 200), ...(width && height ? { width, height } : {}) } };
}
