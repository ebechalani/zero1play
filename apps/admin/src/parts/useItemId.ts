import { useState } from 'react';
import { useParams } from 'react-router';
import { newId } from '@zero1/core';

/**
 * The id in the address. For `new` it invents one that stays while the page is open,
 * so use the result as the `key` of the page: it survives the first save.
 */
export function useItemId(prefix: string): { id: string; isNew: boolean } {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const [invented, setInvented] = useState({ isNew, id: newId(prefix) });
  if (invented.isNew !== isNew) setInvented({ isNew, id: newId(prefix) });
  return { id: isNew ? invented.id : id, isNew };
}
