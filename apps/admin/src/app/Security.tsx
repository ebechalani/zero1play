import { useEffect, useState } from 'react';
import { AdminError, type AccountSecurity } from '@zero1/core';
import { useT, type Phrase } from '@zero1/i18n';
import { Badge, Button, Dialog, Spinner, TextField, useConfirm, useToast } from '@zero1/ui';
import { useAttempt } from './errors.ts';
import { S, SECURITY as K } from './strings.ts';

const isStrong = (password: string) => password.length >= 12 && /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password) && /\d/.test(password);

/** Where administrators protect their own account: a second step for signing in, and another password. */
export function Security({ security, open, onClose }: { security: AccountSecurity; open: boolean; onClose(): void }) {
  const t = useT();
  return (
    <Dialog open={open} onClose={onClose} title={t(S.security)} icon="lock" size="md">
      <div className="security">
        <Authenticator security={security} />
        <Password security={security} />
      </div>
    </Dialog>
  );
}

function Authenticator({ security }: { security: AccountSecurity }) {
  const t = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const attempt = useAttempt();
  const [isOn, setIsOn] = useState<boolean>();
  const [setup, setSetup] = useState<Awaited<ReturnType<AccountSecurity['startAuthenticator']>>>();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<Phrase>();
  const [busy, setBusy] = useState(false);
  useEffect(() => void attempt(() => security.hasAuthenticator()).then(setIsOn), [security, attempt]);

  const during = async (work: () => Promise<unknown>) => {
    setBusy(true);
    await attempt(work);
    setBusy(false);
  };
  const begin = () => during(async () => setSetup(await security.startAuthenticator()));
  const finish = () =>
    during(async () => {
      try {
        await security.confirmAuthenticator(setup!.id, code.replace(/\D/g, ''));
      } catch (error) {
        if (!(error instanceof AdminError) || error.code !== 'wrong-credentials') throw error;
        setProblem(K.wrongCode);
        return;
      } finally {
        setCode('');
      }
      setSetup(undefined);
      setIsOn(true);
      toast.success(t(K.done));
    });
  const remove = async () => {
    const isSure = await confirm({ title: t(K.disconnectTitle), message: t(K.disconnectText), confirmLabel: t(K.disconnect), cancelLabel: t(K.cancel), danger: true, icon: 'lock' });
    if (!isSure) return;
    await during(async () => {
      await security.removeAuthenticator();
      setIsOn(false);
      toast.success(t(K.removed));
    });
  };

  return (
    <section>
      <h3>
        {t(K.app)} {isOn !== undefined && <Badge tone={isOn ? 'leaf' : 'yellow'}>{t(isOn ? K.isOn : K.isOff)}</Badge>}
      </h3>
      <p>{t(K.appText)}</p>
      {isOn === undefined && !setup && <Spinner />}
      {setup && (
        <form
          className="security-setup"
          onSubmit={(event) => {
            event.preventDefault();
            void finish();
          }}
        >
          <img src={setup.qrCode} alt={t(K.picture)} />
          <div>
            <p>{t(K.scan)}</p>
            <p>
              {t(K.secret)}: <code dir="ltr">{setup.secret}</code>
            </p>
            <TextField
              label={t(K.code)}
              error={problem && t(problem)}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,7}"
              required
              autoFocus
              dir="ltr"
              value={code}
              onChange={(value) => {
                setProblem(undefined);
                setCode(value);
              }}
            />
            <div className="security-actions">
              <Button type="submit" variant="primary" loading={busy}>
                {t(K.confirm)}
              </Button>
              <Button onClick={() => setSetup(undefined)}>{t(K.cancel)}</Button>
            </div>
          </div>
        </form>
      )}
      {isOn === false && !setup && (
        <Button variant="primary" icon="lock" loading={busy} onClick={() => void begin()}>
          {t(K.connect)}
        </Button>
      )}
      {isOn && (
        <Button loading={busy} onClick={() => void remove()}>
          {t(K.disconnect)}
        </Button>
      )}
    </section>
  );
}

function Password({ security }: { security: AccountSecurity }) {
  const t = useT();
  const toast = useToast();
  const attempt = useAttempt();
  const [password, setPassword] = useState('');
  const [isWeak, setIsWeak] = useState(false);
  const [busy, setBusy] = useState(false);
  const change = async () => {
    if (!isStrong(password)) return setIsWeak(true);
    setBusy(true);
    await attempt(async () => {
      await security.changePassword(password);
      setPassword('');
      toast.success(t(K.changed));
    });
    setBusy(false);
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void change();
      }}
    >
      <TextField
        label={t(K.password)}
        help={t(K.passwordText)}
        error={isWeak ? t(K.tooWeak) : undefined}
        type="password"
        autoComplete="new-password"
        required
        dir="ltr"
        value={password}
        onChange={(value) => {
          setIsWeak(false);
          setPassword(value);
        }}
      />
      <Button type="submit" loading={busy}>
        {t(K.change)}
      </Button>
    </form>
  );
}
