import { useCallback } from 'react';
import { AdminError } from '@zero1/core';
import { useT, type Phrase } from '@zero1/i18n';
import { useToast } from '@zero1/ui';
import { ERRORS } from './strings.ts';

export const explain = (error: unknown): Phrase => ERRORS[error instanceof AdminError ? error.code : 'server'];

/**
 * Runs something that talks to the server. When it fails, people are told why and
 * the result is undefined, so callers only deal with success.
 */
export function useAttempt() {
  const t = useT();
  const toast = useToast();
  return useCallback(
    async <T>(work: () => Promise<T>): Promise<T | undefined> => {
      try {
        return await work();
      } catch (error) {
        console.error(error);
        // The message of the server is in English and names the detail, such as which field is wrong.
        const isDetailed = error instanceof AdminError && ['invalid', 'too-large'].includes(error.code);
        toast.error(t(explain(error)), isDetailed ? { message: error.message } : undefined);
        return undefined;
      }
    },
    [t, toast],
  );
}
