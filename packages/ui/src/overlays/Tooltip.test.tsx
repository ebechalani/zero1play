// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IconButton } from '../index.ts';

afterEach(cleanup);

describe('Tooltip', () => {
  it('appears when somebody tabs to the control, and Escape takes only the tooltip away', async () => {
    const onKeyDown = vi.fn((event: React.KeyboardEvent) => event.defaultPrevented);
    render(<div onKeyDown={onKeyDown}><IconButton icon="undo" label="Undo" keys="Ctrl+Z" /></div>);
    const button = screen.getByRole('button', { name: 'Undo' });
    button.focus();
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.keyUp(button, { key: 'Tab' });
    expect((await screen.findByRole('tooltip')).textContent).toContain('Undo');
    fireEvent.keyDown(button, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    fireEvent.keyDown(button, { key: 'Escape' });
    // The first press was used up, the second one is free for the dialog around it.
    expect(onKeyDown.mock.results.map((result) => result.value)).toEqual([true, false]);
  });
});
