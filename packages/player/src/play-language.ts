import { createContext } from 'react';
import type { Lang } from '@zero1/core';

/** The language in which children play here. Where nobody says it, that is the one of the page. */
export const PlayLanguage = createContext<Lang | null>(null);
