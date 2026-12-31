import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Icon, Logo } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { grownUpQuestion, PIN_LENGTH, useApp, useSettings, type PinRecord } from '@zero1/runtime';
import { Button, Dialog, RoundButton, TextField, useToast } from '@zero1/ui';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { useGo } from './navigation.ts';
import { paths } from './paths.ts';
import { K, S, WAIT } from './strings.ts';
import './teacher-gate.css';

/** Stays open this long after the last teacher screen, so nobody types the code all day. */
const STAYS_OPEN_MS = 5 * 60_000;
const gate = createStore<{ open: boolean }>(() => ({ open: false }));
let closing: ReturnType<typeof setTimeout> | undefined;

/** Locks the teacher tools again, for example before handing the tablet to a child. */
export const lockTeacherTools = () => gate.setState({ open: false });

/** Asks for the teacher's code before showing what is behind it. Invisible when no code is set. */
export function TeacherGate({ children }: { children: ReactNode }) {
  const pin = useSettings((settings) => settings.pin);
  const open = useStore(gate, (state) => state.open);
  useEffect(() => {
    clearTimeout(closing);
    return () => {
      closing = setTimeout(lockTeacherTools, STAYS_OPEN_MS);
    };
  }, []);
  // Whoever has just chosen a code is the grown-up.
  useEffect(() => {
    if (!pin) gate.setState({ open: true });
  }, [pin]);
  return !pin || open ? children : <CodeScreen pin={pin} onOpen={() => gate.setState({ open: true })} />;
}

function CodeScreen({ pin, onOpen }: { pin: PinRecord; onOpen(): void }) {
  const app = useApp();
  const { t, tn, n } = useLocale();
  const go = useGo();
  const [digits, setDigits] = useState('');
  const [message, setMessage] = useState('');
  const [wait, setWait] = useState(0);
  const [tries, setTries] = useState(0);
  const [forgot, setForgot] = useState(false);
  const busy = useRef(false);

  useEffect(() => void app.pin.waitSeconds().then(setWait), [app]);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const press = async (digit: string) => {
    if (busy.current || wait > 0 || digits.length >= PIN_LENGTH) return;
    const next = digits + digit;
    setDigits(next);
    setMessage('');
    app.audio.sfx('tap');
    if (next.length < PIN_LENGTH) return;
    busy.current = true;
    const result = await app.pin.check(next, pin);
    busy.current = false;
    if (result.ok) {
      app.audio.sfx('unlock');
      return onOpen();
    }
    app.audio.sfx('retry');
    setDigits('');
    setTries((count) => count + 1);
    setMessage(t(S.wrongCode));
    setWait(result.waitSeconds);
  };
  const erase = () => setDigits((entered) => entered.slice(0, -1));

  const handlers = useRef({ press, erase });
  handlers.current = { press, erase };
  // Keys count from the moment the screen is there. After a normal effect, the first digits could get lost.
  useLayoutEffect(() => {
    if (forgot) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const digit = '٠١٢٣٤٥٦٧٨٩'.indexOf(event.key);
      if (/^\d$/.test(event.key)) void handlers.current.press(event.key);
      else if (digit >= 0) void handlers.current.press(String(digit));
      else if (event.key === 'Backspace') handlers.current.erase();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [forgot]);

  return (
    <main className="code-screen">
      <RoundButton icon="back" label={t(K.goHome)} color="white" className="code-back" onClick={(event) => go(paths.home, { origin: event, direction: 'out', replace: true })} />
      <Logo className="code-logo" />
      <section className="code-panel" aria-labelledby="code-title">
        <h1 id="code-title" className="flex items-center justify-center gap-2 text-2xl">
          <Icon name="lock" />
          {t(S.forGrownUps)}
        </h1>
        <p className="mt-1 text-ink-2">{t(S.enterCode)}</p>
        <div className="code-dots" data-shake={tries % 2 === 1 ? 'a' : tries > 0 ? 'b' : undefined} role="img" aria-label={t(S.codeProgress, { n: n(digits.length) })}>
          {Array.from({ length: PIN_LENGTH }, (_, index) => (
            <span key={index} data-on={index < digits.length || undefined} />
          ))}
        </div>
        <p role="status" className="code-message">
          {wait > 0 ? tn(WAIT, wait) : message}
        </p>
        <div className="code-keys" dir="ltr">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'erase'].map((key) =>
            key === '' ? (
              <span key="gap" />
            ) : key === 'erase' ? (
              <button key={key} type="button" className="code-key" aria-label={t(S.deleteDigit)} disabled={digits === ''} onClick={erase}>
                <Icon name="chevron-left" />
              </button>
            ) : (
              <button key={key} type="button" className="code-key" disabled={wait > 0} onClick={() => press(key)}>
                {n(Number(key))}
              </button>
            ),
          )}
        </div>
        <Button variant="quiet" className="mt-4" onClick={() => setForgot(true)}>
          {t(S.forgotCode)}
        </Button>
      </section>
      <ForgottenCode open={forgot} onClose={() => setForgot(false)} />
    </main>
  );
}

/** The code only keeps children out, so a question that is hard for them is enough to remove it. */
function ForgottenCode({ open, onClose }: { open: boolean; onClose(): void }) {
  const app = useApp();
  const { t, n } = useLocale();
  const toast = useToast();
  const [question, setQuestion] = useState(() => grownUpQuestion());
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const western = answer.trim().replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
    if (Number(western) !== question.answer) {
      setQuestion(grownUpQuestion());
      setAnswer('');
      return setWrong(true);
    }
    app.settings.update({ pin: null });
    await app.pin.reset();
    toast.success(t(S.codeRemoved));
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      icon="lock"
      title={t(S.forgotCode)}
      description={t(S.forgotText)}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit" form="forgotten-code">
            {t(S.removeCode)}
          </Button>
        </>
      }
    >
      <form id="forgotten-code" onSubmit={submit}>
        <p className="mb-3 text-xl font-semibold">{t(S.howMuch, { a: n(question.a), b: n(question.b) })}</p>
        <TextField label={t(S.answer)} value={answer} onChange={setAnswer} inputMode="numeric" autoComplete="off" error={wrong ? t(S.notRight) : undefined} data-autofocus />
      </form>
    </Dialog>
  );
}
