import { useState } from 'react';
import { Icon, Logo, Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { useApp, useSignal } from '@zero1/runtime';
import { Button, Dialog, Panel, ProgressBar, Spinner, useToast } from '@zero1/ui';
import { S } from './strings.ts';

/** Which version this is, whether it starts without the internet, and updates of the app itself. */
export function About() {
  const app = useApp();
  const { t } = useLocale();
  const toast = useToast();
  const { appUpdate, offlineReady, installed } = app.platform;
  const update = useSignal(appUpdate);
  const ready = useSignal(offlineReady) || app.platform.kind !== 'web';
  const [looking, setLooking] = useState(false);
  const [share, setShare] = useState<number | null | undefined>();
  const curriculum = app.library.catalog.curriculum.some((node) => node.sample);

  const look = async () => {
    setLooking(true);
    try {
      await appUpdate.check();
      // The answer of a website comes a moment later, through the signal.
      await new Promise((resolve) => setTimeout(resolve, 1500));
      if (!appUpdate.now()) toast.info(t(S.appIsNew));
    } catch {
      toast.info(t(S.notReached));
    } finally {
      setLooking(false);
    }
  };
  const install = async () => {
    setShare(null);
    try {
      await update?.install(setShare);
    } catch (error) {
      console.error('The new version could not be installed.', error);
      setShare(undefined);
      toast.error(t(S.failed));
    }
  };
  return (
    <>
      <section className="about-card">
        <Logo className="about-logo" />
        <div>
          <p className="about-version">{t(S.appVersion, { version: app.version })}</p>
          <p>{t(S.madeBy)}</p>
        </div>
        <p className="about-friends">
          <Mascot who="zero" expression="waving" />
          <Mascot who="one" expression="happy" />
        </p>
      </section>
      {appUpdate.supported ? (
        <Panel title={t(S.appUpdate)} description={t(S.appUpdateText)}>
          {share !== undefined ? (
            <ProgressBar label={t(S.appUpdate)} value={share} />
          ) : (
            <div className="settings-row">
              {update ? (
                <Button variant="primary" icon="update" onClick={() => void install()}>
                  {t(S.installApp)}
                  {update.version && ` (${update.version})`}
                </Button>
              ) : (
                <Button icon="refresh" loading={looking} onClick={() => void look()}>
                  {t(S.lookForApp)}
                </Button>
              )}
            </div>
          )}
        </Panel>
      ) : (
        // A website is always the newest one.
        app.platform.kind !== 'web' && <Panel title={t(S.appUpdate)} description={t(S.updateByHand)} />
      )}
      <InstallAsApp />
      <Panel
        title={
          <span className="settings-title">
            <Icon name={ready ? 'offline' : 'online'} className="size-6" />
            {t(ready ? S.offlineYes : S.offlineNo)}
          </span>
        }
        description={t(ready || installed ? S.offlineYesText : S.offlineNoText)}
      />
      {curriculum && <Panel title={t(S.curriculum)} description={t(S.curriculumText)} />}
      <Thanks />
    </>
  );
}

/** A website can become an app of its own. Some browsers can be asked to do it, others have it in a menu. */
function InstallAsApp() {
  const { platform } = useApp();
  const { t } = useLocale();
  const toast = useToast();
  const install = useSignal(platform.appInstall);
  if (platform.kind !== 'web' || platform.installed) return null;
  return (
    <Panel title={t(S.asApp)} description={t(S.asAppText)}>
      {install ? (
        <Button icon="download" onClick={() => void install().then((done) => done && toast.success(t(S.asAppDone)), () => toast.error(t(S.failed)))}>
          {t(S.asAppNow)}
        </Button>
      ) : (
        <p className="settings-text">{t(S.asAppHow)}</p>
      )}
    </Panel>
  );
}

/** The licences of the fonts and program parts. Most of them ask to be shown with every copy. */
function Thanks() {
  const { t } = useLocale();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const show = async () => {
    setOpen(true);
    if (text) return;
    try {
      const response = await fetch('./licences.txt');
      // Some servers answer with the page of the app when a file is missing.
      if (!response.ok || !response.headers.get('content-type')?.startsWith('text/plain')) throw new Error(`Status ${response.status}`);
      setText(await response.text());
    } catch (error) {
      console.error('The licences could not be read.', error);
      setOpen(false);
      toast.error(t(S.failed));
    }
  };
  return (
    <Panel title={t(S.thanks)} description={t(S.thanksText)}>
      <Button icon="info" onClick={() => void show()}>
        {t(S.showLicences)}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t(S.thanks)} size="lg">
        {text ? (
          <pre className="about-licences" dir="ltr" lang="en" tabIndex={0}>
            {text}
          </pre>
        ) : (
          <Spinner />
        )}
      </Dialog>
    </Panel>
  );
}
