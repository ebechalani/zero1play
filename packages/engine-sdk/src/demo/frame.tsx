import { useState, type ReactNode } from 'react';
import type { Lang, Library, Resource } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { createDemoLibrary } from '../harness/demoLibrary.ts';
import { LibraryProvider, useLibrary } from '../library/context.tsx';

/** The workbench puts the language of the address on the page. */
export const demoLang = (document.documentElement.lang || 'en') as Lang;

/** Language and content for a demo of single components. Whole games use the StageHarness. */
export function DemoFrame({ extra = [], className = 'min-h-screen bg-sky p-6', children }: { extra?: Resource[]; className?: string; children: ReactNode }) {
  const [library] = useState<Library>(() => createDemoLibrary([...createDemoLibrary().resources(), ...extra]));
  return (
    <LocaleProvider lang={demoLang}>
      <LibraryProvider library={library}>
        <main className={className}>{children}</main>
      </LibraryProvider>
    </LocaleProvider>
  );
}

export const useResource = (id: string) => useLibrary().resource(id);
