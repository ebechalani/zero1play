import type { CSSProperties, ReactNode } from 'react';
import type { Lang } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '../index.ts';

const params = new URLSearchParams(location.search);

/** Gives a demo the language of the page (`&lang=ar`) and the text size of the address (`&scale=1.5`). */
export function Frame({ children, sky = false, className = '' }: { children: ReactNode; sky?: boolean; className?: string }) {
  document.documentElement.style.setProperty('--z1-text-scale', params.get('scale') ?? '1');
  return (
    <LocaleProvider lang={document.documentElement.lang as Lang}>
      <UiProvider>
        <main className={`min-h-dvh p-6 sm:p-10 ${sky ? 'bg-sky' : 'bg-paper'} ${className}`} style={sky ? SKY : undefined}>
          {children}
        </main>
      </UiProvider>
    </LocaleProvider>
  );
}

const SKY: CSSProperties = { background: 'linear-gradient(#8fd3ff, #e0f6ff 62%, #a5dc8a 62%, #6fc56a)' };
