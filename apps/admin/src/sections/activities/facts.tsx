// Names and facts that somebody adds to pictures while making a game.
import { useMemo, type ReactNode } from 'react';
import type { Resource, ResourceNote } from '@zero1/core';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { StudioProvider, useStudio, type StudioNotes } from '@zero1/studio';
import { S as EDITOR } from '@zero1/studio/editor/strings.ts';
import { S as SHELVES } from '@zero1/studio/library/strings.ts';
import { useWorkspace } from '../../app/context.tsx';
import { changeItems } from '../../parts/change-items.ts';
import { S } from './strings.ts';

export const withFacts = (picture: Resource, { name, attributes }: Partial<ResourceNote>): Resource => ({
  ...picture,
  name: { ...picture.name, ...name },
  attributes: { ...picture.attributes, ...attributes },
});

/** What the studio tells teachers, whose names stay on their own device. */
const WORDS = new Map([EDITOR.gapsText, SHELVES.ownNamesText].map(({ id }) => [id, S.factsText]));

/** The studio below it saves names and facts in the library, for every game. Favourites stay on this device. */
export function FactsForAll({ children }: { children: ReactNode }) {
  const { lang } = useLocale();
  const host = useStudio();
  const workspace = useWorkspace();
  const notes = useMemo<StudioNotes>(
    () => ({
      ...host.notes,
      async annotate(id, { name, attributes, ...others }) {
        if (name || attributes) await changeItems(workspace, 'resource', [id], (item) => ({ ...item, data: withFacts(item.data, { name, attributes }) }));
        if (Object.keys(others).length > 0) await host.notes.annotate(id, others);
      },
    }),
    [host.notes, workspace],
  );
  return (
    <LocaleProvider lang={lang} overrides={WORDS}>
      <StudioProvider {...host} notes={notes}>
        {children}
      </StudioProvider>
    </LocaleProvider>
  );
}
