import { useState } from 'react';
import type { KeptPicture } from '@zero1/core';

/** The very same picture is in the album only once, so the end of the game shows it once as well. */
const isSame = (a: KeptPicture, b: KeptPicture) => a.bytes.length === b.bytes.length && a.bytes.every((byte, index) => byte === b.bytes[index]);

/** The pictures of this game that are in the album. The end of the game shows them. */
export function useKept(onKeep?: (picture: Promise<KeptPicture>) => Promise<boolean>) {
  const [kept, setKept] = useState<KeptPicture[]>([]);
  const keep = async (made: Promise<KeptPicture>) => {
    // Without an album nobody misses a picture that could not be made into a file.
    if (!onKeep) return void made.catch(() => {});
    if (!(await onKeep(made))) return;
    const picture = await made;
    setKept((before) => (before.some((one) => isSame(one, picture)) ? before : [...before, picture]));
  };
  return { kept, keep: (picture: KeptPicture | Promise<KeptPicture>) => void keep(Promise.resolve(picture)) };
}
