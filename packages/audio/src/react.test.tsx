// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioProvider, useAudio, useCanSpeak, useSpeaking } from './react.tsx';
import { createSignal } from './signal.ts';
import { createSilentEngine } from './silent.ts';
import type { AudioEngine } from './types.ts';

function createEngine() {
  const voices = createSignal();
  const speaking = createSignal<boolean>();
  const state = { canSpeak: false, speaking: false };
  const engine: AudioEngine = {
    ...createSilentEngine(),
    unlock: vi.fn(),
    sfx: vi.fn(),
    canSpeak: () => state.canSpeak,
    onVoicesChanged: voices.on,
    get speaking() {
      return state.speaking;
    },
    onSpeaking: speaking.on,
  };
  return {
    engine,
    installVoice: () => {
      state.canSpeak = true;
      voices.emit();
    },
    speak: (now: boolean) => {
      state.speaking = now;
      speaking.emit(now);
    },
  };
}

function Screen() {
  const audio = useAudio();
  const canSpeak = useCanSpeak('ar');
  const speaking = useSpeaking();
  return <button onClick={() => audio.sfx('tap')}>{`${canSpeak ? 'can speak' : 'cannot speak'}, ${speaking ? 'speaking' : 'silent'}`}</button>;
}
const text = () => screen.getByRole('button').textContent;

afterEach(cleanup);

describe('AudioProvider', () => {
  it('turns the sound on with every kind of touch, and stops listening when it goes', () => {
    const { engine } = createEngine();
    const { unmount } = render(<AudioProvider engine={engine}><Screen /></AudioProvider>);
    expect(engine.unlock).not.toHaveBeenCalled();
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.dispatchEvent(new Event(type));
    expect(engine.unlock).toHaveBeenCalledTimes(4);
    unmount();
    window.dispatchEvent(new Event('pointerdown'));
    expect(engine.unlock).toHaveBeenCalledTimes(4);
  });
  it('hears the touch even when a component keeps it to itself', () => {
    const { engine } = createEngine();
    render(<AudioProvider engine={engine}><div data-testid="greedy" onPointerDown={(event) => event.stopPropagation()} /></AudioProvider>);
    screen.getByTestId('greedy').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(engine.unlock).toHaveBeenCalledOnce();
  });
  it('gives the engine to the components inside', () => {
    const { engine } = createEngine();
    render(<AudioProvider engine={engine}><Screen /></AudioProvider>);
    act(() => screen.getByRole('button').click());
    expect(engine.sfx).toHaveBeenCalledWith('tap');
  });
  it('makes its own engine when it gets none', () => {
    const engines = new Set<AudioEngine>();
    const Collect = () => {
      engines.add(useAudio());
      return null;
    };
    const { rerender } = render(<AudioProvider><Collect /></AudioProvider>);
    rerender(<AudioProvider><Collect /></AudioProvider>);
    expect(engines.size).toBe(1);
  });
});

describe('hooks', () => {
  it('follow the voices of the device and the voice that speaks', () => {
    const { engine, installVoice, speak } = createEngine();
    render(<AudioProvider engine={engine}><Screen /></AudioProvider>);
    expect(text()).toBe('cannot speak, silent');
    act(installVoice);
    expect(text()).toBe('can speak, silent');
    act(() => speak(true));
    expect(text()).toBe('can speak, speaking');
    act(() => speak(false));
    expect(text()).toBe('can speak, silent');
  });
  it('work without a provider, in silence', () => {
    render(<Screen />);
    expect(text()).toBe('cannot speak, silent');
    act(() => screen.getByRole('button').click());
  });
});
