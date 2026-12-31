import { useState, type ReactNode } from 'react';
import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { AudioProvider, useAudio } from '@zero1/audio';
import { LANG_INFO, type Lang } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { Drum, InstrumentPicture, Piano, PICTURED_INSTRUMENTS, Staff, Xylophone, type KeyState } from '../kit/music/index.ts';
import { music } from './logic.ts';
import { view } from './view.ts';

export const Echo = () => <StageHarness view={view} logic={music} config={{ mode: 'echo' }} />;
export const Free = () => <StageHarness view={view} logic={music} config={{ mode: 'free' }} />;
export const Names = () => <StageHarness view={view} logic={music} config={{ mode: 'names' }} />;
export const Read = () => <StageHarness view={view} logic={music} config={{ mode: 'read' }} />;
export const Rhythm = () => <StageHarness view={view} logic={music} config={{ mode: 'rhythm' }} />;

/* The shared instruments of packages/engines/src/kit/music, without a game. */
const lang = (document.documentElement.lang || 'en') as Lang;
const Table = ({ children }: { children: ReactNode }) => (
  <LocaleProvider lang={lang}>
    <AudioProvider>
      <main dir={LANG_INFO[lang].dir} style={{ display: 'grid', gap: 24, padding: 24, background: '#CDEBFF', minHeight: '100vh' }}>
        {children}
      </main>
    </AudioProvider>
  </LocaleProvider>
);
const STATES: Record<number, KeyState> = { 62: 'lit', 64: 'hint', 65: 'right', 67: 'retry' };
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72];

function Instruments() {
  const audio = useAudio();
  const [beats, setBeats] = useState(0);
  return (
    <>
      <div style={{ height: 260 }}>
        <Piano from={60} to={72} onPlay={(pitch) => audio.note(pitch)} colors names stateOf={(pitch) => STATES[pitch]} />
      </div>
      <div style={{ height: 240 }}>
        <Piano from={60} to={84} black onPlay={(pitch) => audio.note(pitch)} stateOf={(pitch) => (pitch === 61 ? 'lit' : pitch === 66 ? 'hint' : STATES[pitch])} />
      </div>
      <div style={{ display: 'flex', gap: 24, height: 420 }}>
        <div style={{ flex: 2 }}>
          <Xylophone bars={SCALE} onPlay={(pitch) => audio.note(pitch, { instrument: 'xylophone' })} stateOf={(pitch) => STATES[pitch]} />
        </div>
        <div style={{ width: 230 }}>
          <Xylophone bars={SCALE} onPlay={(pitch) => audio.note(pitch, { instrument: 'xylophone' })} names />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 24, height: 220 }}>
        <div style={{ flex: 1 }}>
          <Drum label="Drum" beats={beats} onPlay={() => audio.note(48, { instrument: 'handdrum' })} />
        </div>
        <div style={{ flex: 1 }}>
          <Drum label="Drum" glows onPlay={() => setBeats(beats + 1)} />
        </div>
        {PICTURED_INSTRUMENTS.map((name) => (
          <InstrumentPicture key={name} name={name} className="mu-demo" />
        ))}
      </div>
    </>
  );
}
export const Kit = () => (
  <Table>
    <Instruments />
  </Table>
);

const LENGTHS = [0.5, 1, 1.5, 2, 3, 4, 0.5, 1];
export const Staves = () => (
  <Table>
    <div style={{ height: 230, background: '#fff' }}>
      <Staff notes={SCALE.map((pitch, i) => ({ pitch, beats: LENGTHS[i], label: 'do' }))} colors />
    </div>
    <div style={{ height: 230, background: '#fff' }}>
      <Staff notes={[60, 64, 66, 71, 73, 77, 81, 84].map((pitch, i) => ({ pitch, state: (['right', 'now', 'sounds', 'retry', 'ghost'] as const)[i] }))} />
    </div>
    <div style={{ height: 230, background: '#fff' }}>
      <Staff clef="bass" notes={[60, 59, 57, 50, 45, 43, 41, 40].map((pitch, i) => ({ pitch, beats: LENGTHS[i] }))} />
    </div>
  </Table>
);
