import type { PackFile } from '../content/types.ts';
import { readActivityFile, type ActivityFile, type ReadActivityFileOptions } from './activity-file.ts';
import { openZero1File } from './format.ts';
import { PACK_FILE_LIMITS, readPackFile, type ReadPackFileOptions } from './pack-file.ts';

export type Zero1File = ({ format: 'zero1.activity' } & ActivityFile) | ({ format: 'zero1.pack' } & PackFile);

/** Opens a .zero1 or a .zero1pack file. What it is gets decided by its content, because names get lost in chats and downloads. */
export async function readZero1File(bytes: Uint8Array, options: ReadPackFileOptions & ReadActivityFileOptions): Promise<Zero1File> {
  const { format } = openZero1File(bytes, { ...PACK_FILE_LIMITS, ...options.limits });
  if (format === 'zero1.pack') return { format, ...(await readPackFile(bytes, options)) };
  return { format, ...(await readActivityFile(bytes, options)) };
}
