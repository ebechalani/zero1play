import { Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Icon, Logo } from '@zero1/art';
import { LANG_INFO, LANGS } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Badge, IconButton, LinkButton, Menu, Spinner, Tooltip } from '@zero1/ui';
import { isEmpty } from '../sections/releases/changes.ts';
import { useNextRelease } from '../sections/releases/useNextRelease.ts';
import { usePortal } from './context.tsx';
import { useLanguage } from './language.tsx';
import { PLACES } from './nav.ts';
import { Security } from './Security.tsx';
import { P, S } from './strings.ts';
import { useWide } from './useWide.ts';

/** The top bar looks at the next release when nothing was saved for a while: publishing is work for the server. */
const CALM_MS = 4000;

/**
 * Links are written as plain "#/…" addresses. The browser would follow them by itself, but
 * only the router asks before unsaved work is lost.
 */
function useLinks() {
  const navigate = useNavigate();
  return (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a[href^="#/"]');
    if (!link || link.hasAttribute('target') || link.hasAttribute('download')) return;
    event.preventDefault();
    void navigate(link.getAttribute('href')!.slice(1));
  };
}

/** Keyboards and screen readers go along to a new page, unless it has already put them somewhere. */
function useFocusOnArrival(pathname: string) {
  const page = useRef<HTMLElement>(null);
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    if (!page.current!.contains(document.activeElement)) page.current!.focus({ preventScroll: true });
  }, [pathname]);
  return page;
}

/** The sidebar and the top row that surround every page. */
export function Frame() {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const page = useFocusOnArrival(pathname);
  const followLink = useLinks();
  const isWide = useWide();
  const [isOpen, setIsOpen] = useState(false);
  // Going somewhere closes the menu, and a wider window has no menu to close.
  useEffect(() => setIsOpen(false), [pathname, isWide]);
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [isOpen]);

  return (
    <div className="portal" data-menu={isOpen || undefined} onClick={followLink}>
      <aside className="portal-side" aria-label={t(S.menu)} inert={!isWide && !isOpen}>
        <Sidebar />
      </aside>
      {isOpen && <div className="portal-scrim" onClick={() => setIsOpen(false)} />}
      <div className="portal-main" inert={isOpen}>
        <header className="portal-top">
          {!isWide && <IconButton icon="menu" label={t(S.menu)} aria-expanded={isOpen} onClick={() => setIsOpen(true)} />}
          <Mode />
          <Waiting />
          <Account />
        </header>
        <main ref={page} className="portal-page" tabIndex={-1}>
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function Sidebar() {
  const { t } = useLocale();
  return (
    <>
      <NavLink to="/" className="portal-brand">
        <Logo className="portal-logo" />
        <span>{t(S.portal)}</span>
      </NavLink>
      <nav>
        {PLACES.map(({ heading, places }) => (
          <div key={heading?.id ?? 'start'}>
            {heading && <h2>{t(heading)}</h2>}
            {places.map(({ path, label, icon }) => (
              <NavLink key={path} to={path} end={path === '/'} className="portal-link">
                <span>
                  <Icon name={icon} />
                </span>
                {t(label)}
              </NavLink>
            ))}
          </div>
        ))}
        <p className="portal-credit">{t(S.createdBy)}</p>
      </nav>
    </>
  );
}

/** Says clearly when nothing leaves this computer. */
function Mode() {
  const { t } = useLocale();
  const { workspace } = usePortal();
  if (workspace.backend.kind !== 'demo') return null;
  return (
    <Tooltip label={t(S.demoText)}>
      <span tabIndex={0}>
        <Badge tone="yellow" icon="info">
          <span className="portal-if-wide">{t(S.demo)}</span>
          <span className="portal-if-narrow">{t(S.demoShort)}</span>
        </Badge>
      </span>
    </Tooltip>
  );
}

/** How much has not been published yet. Says nothing as long as it is not known. */
function Waiting() {
  const { t, tn } = useLocale();
  const { preview, count } = useNextRelease(true, CALM_MS);
  if (!preview) return <span className="portal-waiting" data-quiet />;
  // The first release is number one. Before it, "everything" would be nothing.
  if (isEmpty(preview)) return <span className="portal-waiting" data-quiet>{preview.nextRelease > 1 && t(S.allPublished)}</span>;
  return (
    <span className="portal-waiting">
      {/* None, when only the way a pack is written has changed. */}
      {count > 0 && <span>{tn(P.waiting, count)}</span>}
      <LinkButton href="#/releases" variant="primary" size="sm" icon="publish">
        {t(S.publish)}
      </LinkButton>
    </span>
  );
}

function Account() {
  const { t, lang } = useLocale();
  const { user, signOut, workspace } = usePortal();
  const { security } = workspace.backend;
  const { setLang } = useLanguage();
  const [isSecuring, setIsSecuring] = useState(false);
  return (
    <div className="portal-account">
      <Menu
        label={t(S.language)}
        align="end"
        trigger={<IconButton icon="language" label={t(S.language)} />}
        entries={LANGS.map((code) => ({ label: LANG_INFO[code].nativeName, checked: code === lang, onSelect: () => setLang(code) }))}
      />
      <Menu
        label={user.name}
        align="end"
        trigger={
          <button type="button" className="portal-user">
            <span aria-hidden="true">{user.name.slice(0, 1).toLocaleUpperCase()}</span>
            <span className="portal-user-name">{user.name}</span>
          </button>
        }
        entries={[
          { heading: user.email },
          ...(security ? [{ label: t(S.security), icon: 'lock', onSelect: () => setIsSecuring(true) } as const] : []),
          // Fonts and program parts ask that their licences travel with them.
          { label: t(S.licences), icon: 'info', onSelect: () => void window.open('./licences.txt', '_blank', 'noopener') },
          { label: t(S.signOut), icon: 'logout', onSelect: () => void signOut() },
        ]}
      />
      {security && <Security security={security} open={isSecuring} onClose={() => setIsSecuring(false)} />}
    </div>
  );
}

export function PageLoading() {
  const { t } = useLocale();
  return (
    <div className="portal-loading" role="status">
      <Spinner />
      <span className="sr-only">{t(S.loading)}</span>
    </div>
  );
}
