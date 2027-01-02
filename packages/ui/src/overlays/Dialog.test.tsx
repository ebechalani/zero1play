// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, Dialog, KidDialog, SelectField, TextField, ToyButton, UiProvider, useConfirm, type DialogProps } from '../index.ts';

afterEach(cleanup);

function Page(props: Partial<DialogProps>) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  return (
    <>
      <Button onClick={() => setOpen(true)}>New</Button>
      <Dialog title="New collection" open={open} onClose={() => setOpen(false)} footer={<Button type="submit">Create</Button>} {...props}>
        <TextField label="Name" value={name} onChange={setName} />
      </Dialog>
    </>
  );
}

function openPage(props: Partial<DialogProps> = {}) {
  render(<Page {...props} />);
  const opener = screen.getByRole('button', { name: 'New' });
  opener.focus();
  fireEvent.click(opener);
  return opener;
}
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('Dialog', () => {
  it('is named by its title and starts in the content, not on the close button', () => {
    openPage();
    expect(screen.getByRole('dialog', { name: 'New collection' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
  });

  it('keeps Tab inside, in both directions', () => {
    openPage();
    const [first, last] = [screen.getByLabelText('Name'), screen.getByRole('button', { name: 'Close' })];
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('closes with Escape and gives the focus back', async () => {
    const opener = openPage();
    fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
    await gone();
    expect(document.activeElement).toBe(opener);
  });

  it('leaves Escape to the open list of a select field', () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="View" onClose={onClose}>
        <SelectField label="Show" value="words" onChange={() => {}} options={[{ value: 'words', label: 'Words' }]} />
      </Dialog>,
    );
    fireEvent.keyDown(screen.getByRole('option', { name: 'Words' }), { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText('Show'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('gives the focus back to the first button when one dialog follows another', async () => {
    function Steps() {
      const [step, setStep] = useState(0);
      return (
        <>
          <Button onClick={() => setStep(1)}>Start</Button>
          <Dialog title="One" open={step === 1} onClose={() => setStep(0)} footer={<Button onClick={() => setStep(2)}>Next</Button>} />
          <Dialog title="Two" open={step === 2} onClose={() => setStep(0)} />
        </>
      );
    }
    render(<Steps />);
    const start = screen.getByRole('button', { name: 'Start' });
    start.focus();
    fireEvent.click(start);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'One' })).toBeNull());
    const second = screen.getByRole('dialog', { name: 'Two' });
    expect(second.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await gone();
    expect(document.activeElement).toBe(start);
  });

  it('gives the focus back when it leaves the page at once, also inside another dialog', () => {
    function Asked() {
      const [asks, setAsks] = useState(false);
      return (
        <Dialog open title="Game" onClose={() => {}} footer={<Button onClick={() => setAsks(true)}>Delete</Button>}>
          {asks && <Dialog open title="Sure?" onClose={() => setAsks(false)} />}
        </Dialog>
      );
    }
    render(<Asked />);
    const opener = screen.getByRole('button', { name: 'Delete' });
    opener.focus();
    fireEvent.click(opener);
    const question = screen.getByRole('dialog', { name: 'Sure?' });
    expect(question.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Sure?' })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes with a click outside, but not when a text selection ends there', async () => {
    openPage();
    const dialog = screen.getByRole('dialog');
    fireEvent.pointerDown(screen.getByLabelText('Name'));
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeTruthy();
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    await gone();
  });

  it('stays open when it must be answered', () => {
    openPage({ dismissible: false });
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    expect((dialog as HTMLDialogElement).open).toBe(true);
  });

  it('submits as a form', () => {
    const onSubmit = vi.fn();
    openPage({ onSubmit });
    fireEvent.submit(screen.getByLabelText('Name'));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('stops the page behind it from scrolling, and lets go afterwards', async () => {
    openPage();
    expect(document.documentElement.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await gone();
    expect(document.documentElement.style.overflow).toBe('');
  });
});

describe('KidDialog', () => {
  it('puts the focus on the likely answer', () => {
    render(
      <KidDialog open title="Stop playing?" onClose={() => {}} actions={<><ToyButton>Stop</ToyButton><ToyButton data-autofocus>Keep playing</ToyButton></>} />,
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep playing' }));
  });
});

describe('useConfirm', () => {
  function Asker({ onAnswer }: { onAnswer(yes: boolean): void }) {
    const confirm = useConfirm();
    return <Button onClick={async () => onAnswer(await confirm({ title: 'Delete it?', confirmLabel: 'Delete', danger: true }))}>Ask</Button>;
  }
  const ask = () => {
    const onAnswer = vi.fn();
    render(<UiProvider><Asker onAnswer={onAnswer} /></UiProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    return onAnswer;
  };

  it('answers yes', async () => {
    const onAnswer = ask();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith(true));
    await gone();
  });
  it('answers no to Escape, and the safe button has the focus when something would be lost', async () => {
    const onAnswer = ask();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith(false));
  });
});
