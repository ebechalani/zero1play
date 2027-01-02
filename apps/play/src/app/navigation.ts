import { useCallback, type MouseEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

/** Where the circle opens or closes: the touched thing, or the middle of the screen. */
type Origin = Pick<MouseEvent, 'currentTarget'> | Element | null | undefined;

function aimCircle(origin: Origin, direction: 'in' | 'out') {
  const root = document.documentElement;
  const element = origin instanceof Element ? origin : origin?.currentTarget;
  const box = element instanceof Element ? element.getBoundingClientRect() : null;
  root.style.setProperty('--nav-x', `${box ? box.left + box.width / 2 : innerWidth / 2}px`);
  root.style.setProperty('--nav-y', `${box ? box.top + box.height / 2 : innerHeight / 2}px`);
  root.dataset.nav = direction;
}

export interface GoOptions {
  origin?: Origin;
  /** `out` closes a circle over the current screen, for going back. */
  direction?: 'in' | 'out';
  replace?: boolean;
}

/**
 * Moves between screens. The next one opens as a Zero, a growing circle around
 * what was touched. Without animations when somebody prefers that, or when the
 * device cannot draw the circle (`watchCircle`).
 */
export function useGo() {
  const navigate = useNavigate();
  return useCallback(
    (to: string, { origin, direction = 'in', replace = false }: GoOptions = {}) => {
      const { motion, circle } = document.documentElement.dataset;
      const animate = motion !== 'reduced' && circle !== 'none';
      if (animate) aimCircle(origin, direction);
      return navigate(to, { replace, viewTransition: animate });
    },
    [navigate],
  );
}

/** Back to where `?from=` says, otherwise to `fallback`. Always inside the app. A screen that keeps its place itself gives its own `from`. */
export function useGoBack(fallback: string, own?: string) {
  const go = useGo();
  const [params] = useSearchParams();
  const from = own ?? params.get('from');
  const target = from?.startsWith('/') && !from.startsWith('//') ? from : fallback;
  return useCallback((origin?: Origin) => go(target, { origin, direction: 'out', replace: true }), [go, target]);
}

export type PanelId = 'language' | 'sound' | 'accessibility';
const PANELS: readonly string[] = ['language', 'sound', 'accessibility'] satisfies PanelId[];

/**
 * Small settings that open over any screen. The open one is part of the address,
 * so the back button of a tablet closes it.
 */
export function usePanel() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const wanted = params.get('panel');
  const panel = wanted && PANELS.includes(wanted) ? (wanted as PanelId) : null;
  const open = useCallback(
    (id: PanelId) => {
      const next = new URLSearchParams(location.search);
      next.set('panel', id);
      void navigate({ search: next.toString() }, { state: { panel: true }, replace: panel !== null });
    },
    [navigate, location.search, panel],
  );
  const close = useCallback(() => {
    if ((location.state as { panel?: boolean } | null)?.panel) return void navigate(-1);
    const next = new URLSearchParams(location.search);
    next.delete('panel');
    void navigate({ search: next.toString() }, { replace: true });
  }, [navigate, location]);
  return { panel, open, close };
}
