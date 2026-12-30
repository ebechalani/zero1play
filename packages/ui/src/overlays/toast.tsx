import { createContext, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '@zero1/art';
import { useT } from '@zero1/i18n';
import { Button } from '../actions/Button.tsx';
import { settled } from '../lib/dom.ts';
import { useFrontModal } from '../lib/modal.tsx';
import { S } from '../strings.ts';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';
export interface ToastOptions {
  title: string;
  message?: string;
  tone?: ToastTone;
  /** One thing to do about it, such as "Undo". */
  action?: { label: string; onAction(): void };
  /** Milliseconds on screen, or null to stay until it is dismissed. */
  duration?: number | null;
}
type Extra = Omit<ToastOptions, 'title' | 'tone'>;

export interface Toaster {
  /** Shows a message and returns its id. */
  show(options: ToastOptions): string;
  success(title: string, extra?: Extra): string;
  info(title: string, extra?: Extra): string;
  warning(title: string, extra?: Extra): string;
  error(title: string, extra?: Extra): string;
  dismiss(id: string): void;
}

interface Toast extends ToastOptions {
  id: string;
  leaving?: boolean;
}

const ICONS: Record<ToastTone, IconName> = { success: 'success', info: 'info', warning: 'warning', error: 'error' };
/** More than this many at once is noise. The oldest one makes room. */
const MOST = 4;

const ToastContext = createContext<Toaster | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const count = useRef(0);
  const modal = useFrontModal();

  const toaster = useMemo<Toaster>(() => {
    const show = (options: ToastOptions) => {
      const id = `toast-${++count.current}`;
      setToasts((list) => [...list.slice(1 - MOST), { ...options, id }]);
      return id;
    };
    const as = (tone: ToastTone) => (title: string, extra?: Extra) => show({ ...extra, title, tone });
    return {
      show,
      success: as('success'),
      info: as('info'),
      warning: as('warning'),
      error: as('error'),
      dismiss: (id) => setToasts((list) => list.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast))),
    };
  }, []);

  return (
    <ToastContext value={toaster}>
      {children}
      {createPortal(
        <ToastList toasts={toasts} onDismiss={toaster.dismiss} onGone={(id) => setToasts((list) => list.filter((toast) => toast.id !== id))} />,
        modal ?? document.body,
      )}
    </ToastContext>
  );
}

/** Short messages about something that just happened: `useToast().success('Saved')`. */
export function useToast(): Toaster {
  const toaster = useContext(ToastContext);
  if (!toaster) throw new Error('useToast needs a <UiProvider> around the app');
  return toaster;
}

interface ToastListProps {
  toasts: Toast[];
  onDismiss(id: string): void;
  onGone(id: string): void;
}

function ToastList({ toasts, onDismiss, onGone }: ToastListProps) {
  const t = useT();
  /** Nobody should have to hurry: the clock stops while the pointer or the focus is on a message. */
  const [held, setHeld] = useState(false);
  return (
    <section
      aria-label={t(S.notifications)}
      aria-live="polite"
      className="z1-toasts"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} held={held} onDismiss={onDismiss} onGone={onGone} />
      ))}
    </section>
  );
}

function ToastCard({ toast, held, onDismiss, onGone }: Omit<ToastListProps, 'toasts'> & { toast: Toast; held: boolean }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const { id, title, message, tone = 'info', action, leaving = false } = toast;
  // Longer texts and buttons need more time.
  const { duration = 4000 + 40 * (title.length + (message?.length ?? 0)) + (action || tone === 'error' ? 4000 : 0) } = toast;

  useEffect(() => {
    if (held || leaving || duration === null) return;
    const timer = window.setTimeout(() => onDismiss(id), duration);
    return () => window.clearTimeout(timer);
  }, [held, leaving, duration, id, onDismiss]);

  const gone = useEffectEvent(() => onGone(id));
  useEffect(() => {
    if (leaving) void settled(ref.current).then(() => gone());
  }, [leaving]);

  return (
    <div ref={ref} role={tone === 'error' ? 'alert' : undefined} className="z1-toast" data-tone={tone} data-leaving={leaving || undefined}>
      <Icon name={ICONS[tone]} className="z1-toast-icon" />
      <div className="z1-toast-text">
        <strong>{title}</strong>
        {message && <p>{message}</p>}
      </div>
      {action && (
        <Button
          size="sm"
          variant="quiet"
          onClick={() => {
            onDismiss(id);
            action.onAction();
          }}
        >
          {action.label}
        </Button>
      )}
      <button type="button" className="z1-toast-close" aria-label={t(S.close)} onClick={() => onDismiss(id)}>
        <Icon name="close" />
      </button>
    </div>
  );
}
