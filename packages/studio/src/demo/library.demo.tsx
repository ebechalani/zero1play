import { useState } from 'react';
import { ResourceBrowser, ResourcePicker, useLibrarySearch } from '../index.ts';
import { StudioDemo } from './world.tsx';

const noop = () => {};

export const Many = () => (
  <StudioDemo>
    <ResourcePicker open onClose={noop} onPick={noop} title={{ en: 'Which pictures?', fr: 'Quelles images ?', ar: 'أي صور؟' }} kinds={['object', 'animal']} min={2} max={12} selected={['cow', 'horse', 'apple']} />
  </StudioDemo>
);

export const Backgrounds = () => (
  <StudioDemo>
    <ResourcePicker open onClose={noop} onPick={noop} title={{ en: 'Where does it happen?', fr: 'Où cela se passe-t-il ?', ar: 'أين يحدث ذلك؟' }} kinds={['background']} max={1} selected={['bg-farm']} />
  </StudioDemo>
);

function Panel() {
  const state = useLibrarySearch(['object', 'animal']);
  const [chosen, setChosen] = useState<string[]>(['cow']);
  return (
    <div style={{ width: 300, height: '100dvh', padding: 16, background: 'white' }}>
      <ResourceBrowser state={state} layout="narrow" chosen={chosen} onChoose={({ id }) => setChosen(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id])} />
    </div>
  );
}
export const Side = () => (
  <StudioDemo>
    <Panel />
  </StudioDemo>
);
