import { useState, type FormEvent } from 'react';
import { Logo, Mascot } from '@zero1/art';
import { AdminError, type AdminBackend, type AdminUser } from '@zero1/core';
import { useT, type Phrase } from '@zero1/i18n';
import { Button, Panel, TextField } from '@zero1/ui';
import { explain } from './errors.ts';
import { S } from './strings.ts';

/** The door of the portal. Accounts with an authenticator app are asked for a code as well. */
export function SignIn({ backend, onDone, message }: { backend: AdminBackend; onDone(user: AdminUser): void; message?: Phrase }) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'password' | 'code'>('password');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Phrase | undefined>(message);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem(undefined);
    try {
      const result = step === 'password' ? await backend.signIn(email.trim(), password) : await backend.submitCode(code.replace(/\D/g, ''));
      if (result.status === 'ok') return onDone(result.user);
      setPassword('');
      setStep('code');
    } catch (error) {
      if (!(error instanceof AdminError)) console.error(error);
      setProblem(explain(error));
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="sign-in">
      <Mascot who="zero" expression="waving" className="sign-in-zero" />
      <form onSubmit={submit}>
        <Panel>
          <Logo className="sign-in-logo" />
          <h1>{t(S.portal)}</h1>
          <p>{t(S.signInText)}</p>
          {problem && (
            <p className="sign-in-problem" role="alert">
              {t(problem)}
            </p>
          )}
          {step === 'password' ? (
            <>
              <TextField key="email" label={t(S.email)} type="email" name="email" autoComplete="username" required autoFocus dir="ltr" value={email} onChange={setEmail} />
              <TextField key="password" label={t(S.password)} type="password" name="password" autoComplete="current-password" required dir="ltr" value={password} onChange={setPassword} />
            </>
          ) : (
            <TextField key="code" label={t(S.code)} help={t(S.codeText)} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus dir="ltr" value={code} onChange={setCode} />
          )}
          <Button type="submit" variant="primary" size="lg" loading={busy} className="sign-in-button">
            {t(S.signIn)}
          </Button>
          {backend.kind === 'demo' && (
            <p className="sign-in-demo">
              <strong>{t(S.demo)}.</strong> {t(S.demoText)} {t(S.demoAccounts)}
            </p>
          )}
          <p className="sign-in-credit">{t(S.createdBy)}</p>
        </Panel>
      </form>
      <Mascot who="one" expression="happy" className="sign-in-one" />
    </main>
  );
}
