// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoundButton, SoundFeedbackProvider, ToyButton } from '../index.ts';

afterEach(cleanup);

describe('toy buttons', () => {
  it('ask for a sound with every press: the usual one, their own or none', () => {
    const play = vi.fn();
    render(
      <SoundFeedbackProvider play={play}>
        <ToyButton>Play</ToyButton>
        <RoundButton icon="close" label="Close" sound="close" />
        <ToyButton sound={null}>Read aloud</ToyButton>
      </SoundFeedbackProvider>,
    );
    for (const name of ['Play', 'Close', 'Read aloud']) fireEvent.click(screen.getByRole('button', { name }));
    expect(play.mock.calls).toEqual([['tap'], ['close']]);
  });

  it('do nothing while they are loading, and keep their name', () => {
    const [play, onClick] = [vi.fn(), vi.fn()];
    render(
      <SoundFeedbackProvider play={play}>
        <ToyButton loading onClick={onClick}>
          Play
        </ToyButton>
      </SoundFeedbackProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(onClick).not.toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
  });
});
