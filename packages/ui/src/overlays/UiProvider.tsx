import type { ReactNode } from 'react';
import { ConfirmProvider } from './confirm.tsx';
import { ToastProvider } from './toast.tsx';

/** Goes once around the app, inside `LocaleProvider`. Shows toasts and confirmation dialogs. */
export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>{children}</ConfirmProvider>
    </ToastProvider>
  );
}
