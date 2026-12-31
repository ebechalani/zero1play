import { useRouteError } from 'react-router';
import { Mascot } from '@zero1/art';
import { useT, type Phrase } from '@zero1/i18n';
import { Button, EmptyState, LinkButton, type NotLoadedProps } from '@zero1/ui';
import { S } from './strings.ts';

/** Shown instead of a page that failed. The sidebar stays, so there is always a way out. */
export function PageFailed() {
  const error = useRouteError();
  const t = useT();
  console.error('A page failed.', error);
  return (
    <EmptyState
      illustration={<Mascot who="zero" expression="surprised" />}
      title={t(S.oops)}
      text={
        <>
          {t(S.oopsText)}
          <code className="portal-reason" dir="ltr">
            {String(error)}
          </code>
        </>
      }
      action={
        <Button variant="primary" icon="refresh" onClick={() => location.reload()}>
          {t(S.reload)}
        </Button>
      }
    />
  );
}

/** Shown instead of a page whose code did not arrive. */
export function PageNotLoaded({ onRetry, isTrying }: NotLoadedProps) {
  const t = useT();
  return (
    <EmptyState
      illustration={<Mascot who="one" expression="thinking" />}
      title={t(S.notLoaded)}
      text={t(S.notLoadedText)}
      action={
        <Button variant="primary" icon="refresh" loading={isTrying} onClick={onRetry}>
          {t(S.tryAgain)}
        </Button>
      }
    />
  );
}

/** Before there is a portal: the server does not answer. */
export function CannotLoad({ reason, onRetry }: { reason: Phrase; onRetry(): void }) {
  const t = useT();
  return (
    <main className="sign-in">
      <EmptyState
        illustration={<Mascot who="one" expression="thinking" />}
        title={t(S.loadFailed)}
        text={t(reason)}
        action={
          <Button variant="primary" icon="refresh" onClick={onRetry}>
            {t(S.tryAgain)}
          </Button>
        }
      />
    </main>
  );
}

/** For an address of something that was deleted, or never existed. */
export function NotFound({ back }: { back: string }) {
  const t = useT();
  return (
    <EmptyState
      illustration={<Mascot who="one" expression="thinking" />}
      title={t(S.notFound)}
      text={t(S.notFoundText)}
      action={
        <LinkButton variant="primary" icon="back" href={`#${back}`}>
          {t(S.back)}
        </LinkButton>
      }
    />
  );
}
