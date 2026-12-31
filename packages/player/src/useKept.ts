import { useState } from 'react';
import type { KeptPicture } from '@zero1/core';

/** The very same picture is in the album only once, so the end of the game shows it once as well. */
const isSame = (a: KeptPicture, b: KeptPicture) => a.bytes.length === b.bytes.length && a.bytes.every((byte, index) => byte === b.bytes[index]);

/** The pictures of this game that are in the album. The end of the game shows them. */
export function useKept(onKeep?: (picture: KeptPicture) => Promise<boolean>) {
  const [kept, setKept] = useState<KeptPicture[]>([]);
  const keep = async (picture: KeptPicture) => {
    if (await onKeep?.(picture)) setKept((before) => (before.some((one) => isSame(one, picture)) ? before : [...before, picture]));
  };
  return { kept, keep: (picture: KeptPicture) => void keep(picture) };
}
