import { useState } from 'react';
import { useLocale } from '@zero1/i18n';
import { createPin, isValidPin, PIN_LENGTH, useApp, useSettings } from '@zero1/runtime';
import { Badge, Button, Dialog, Panel, SelectField, TextField, useToast } from '@zero1/ui';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { lockTeacherTools } from '../../app/TeacherGate.tsx';
import { S } from './strings.ts';

/** The code in front of the grown-up tools, and how long results are kept. */
export function CodeAndHistory() {
  const app = useApp();
  const { t } = useLocale();
  const go = useGo();
  const toast = useToast();
  const pin = useSettings((settings) => settings.pin);
  const keep = useSettings((settings) => settings.keepHistoryDays);
  const [asking, setAsking] = useState(0);

  const remove = async () => {
    app.settings.update({ pin: null });
    await app.pin.reset();
    toast.success(t(S.codeRemoved));
  };
  // Locked once this page is gone. Otherwise it would ask for the code while it closes.
  const lock = (origin: Element) => void Promise.resolve(go(paths.home, { origin, direction: 'out' })).finally(lockTeacherTools);
  const setKeep = (value: string) => {
    const days = value === '' ? null : Number(value);
    app.settings.update({ keepHistoryDays: days });
  };
  // A value from somewhere else, such as an older version, stays visible.
  const terms = [
    { value: '', label: t(S.keepForever) },
    { value: '365', label: t(S.keepYear) },
    { value: '180', label: t(S.keepHalf) },
    { value: '90', label: t(S.keepMonths) },
  ];

  return (
    <>
      <Panel
        title={
          <span className="settings-title">
            {t(S.codeTitle)}
            <Badge tone={pin ? 'leaf' : 'neutral'} dot>
              {t(pin ? S.codeOn : S.codeOff)}
            </Badge>
          </span>
        }
        description={t(S.codeText)}
      >
        <div className="settings-row">
          <Button variant={pin ? 'secondary' : 'primary'} icon="pin" onClick={() => setAsking((count) => count + 1)}>
            {t(pin ? S.changeCode : S.setCode)}
          </Button>
          {pin && (
            <>
              <Button icon="lock" onClick={(event) => lock(event.currentTarget)}>
                {t(S.lockNow)}
              </Button>
              <Button variant="quiet" icon="unlock" onClick={() => void remove()}>
                {t(S.removeCode)}
              </Button>
            </>
          )}
        </div>
      </Panel>
      <Panel title={t(S.historyTitle)} description={t(S.historyText)}>
        <SelectField
          className="settings-field"
          label={t(S.keep)}
          help={t(S.keepHelp)}
          value={String(keep ?? '')}
          onChange={setKeep}
          options={terms}
        />
      </Panel>
      {asking > 0 && <CodeDialog key={asking} />}
    </>
  );
}

const western = (text: string) => text.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660)).replace(/\D/g, '').slice(0, PIN_LENGTH);

function CodeDialog() {
  const app = useApp();
  const { t } = useLocale();
  const toast = useToast();
  const [open, setOpen] = useState(true);
  const [code, setCode] = useState('');
  const [again, setAgain] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const short = !isValidPin(code);
  const different = code !== again;
  const save = async () => {
    setTried(true);
    if (short || different || busy) return;
    setBusy(true);
    const pin = await createPin(code);
    await app.pin.reset();
    app.settings.update({ pin });
    toast.success(t(S.codeSet));
    setOpen(false);
  };
  const field = { inputMode: 'numeric', type: 'password', autoComplete: 'off', maxLength: PIN_LENGTH } as const;
  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      onSubmit={() => void save()}
      size="sm"
      icon="pin"
      title={t(S.setCode)}
      footer={
        <>
          <Button onClick={() => setOpen(false)}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit" loading={busy}>
            {t(S.save)}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <TextField label={t(S.newCode)} value={code} onChange={(text) => setCode(western(text))} error={tried && short ? t(S.codeShort) : undefined} {...field} data-autofocus />
        <TextField label={t(S.repeatCode)} value={again} onChange={(text) => setAgain(western(text))} error={tried && !short && different ? t(S.codeDifferent) : undefined} {...field} />
      </div>
    </Dialog>
  );
}
