import { useMemo, useState } from 'react';
import { useTemplates } from '../editor/Games.tsx';
import { KindsOfGames, type Look } from '../kinds/KindsOfGames.tsx';
import { contentLibrary } from './content.ts';
import { StudioDemo } from './world.tsx';

const Kinds = () => {
  const [look, setLook] = useState<Look>({ words: '', group: '' });
  return <KindsOfGames templates={useTemplates()} look={look} onLook={setLook} onChoose={({ id }) => console.info('chosen', id)} />;
};

/** Every kind of game there is. */
export function All() {
  const library = useMemo(contentLibrary, []);
  return (
    <StudioDemo library={library}>
      <main style={{ height: '100dvh', overflow: 'auto', padding: '1rem clamp(1rem, 3vw, 2rem)' }}>
        <Kinds />
      </main>
    </StudioDemo>
  );
}
