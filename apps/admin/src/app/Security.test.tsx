// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminError, type AccountSecurity } from '@zero1/core';
import { LocaleProvider } from '@zero1/i18n';
import { UiProvider } from '@zero1/ui';
import { Security } from './Security.tsx';

let isOn = false;
const security = {
  hasAuthenticator: vi.fn(async () => isOn),
  startAuthenticator: vi.fn(async () => ({ id: 'factor-1', qrCode: 'data:image/svg+xml,%3Csvg%2F%3E', secret: 'JBSWY3DPEHPK3PXP' })),
  confirmAuthenticator: vi.fn(async (_id: string, code: string) => {
    if (code !== '123456') throw new AdminError('wrong-credentials', 'Invalid TOTP code entered');
  }),
  removeAuthenticator: vi.fn(async () => {}),
  changePassword: vi.fn(async (_password: string) => {}),
} satisfies AccountSecurity;

const open = () =>
  render(
    <LocaleProvider lang="en">
      <UiProvider>
        <Security security={security} open onClose={() => {}} />
      </UiProvider>
    </LocaleProvider>,
  );

beforeEach(() => {
  isOn = false;
  vi.clearAllMocks();
});
afterEach(cleanup);

it('connects an authenticator app only after a code from it was right', async () => {
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Connect an app' }));
  expect((await screen.findByAltText('QR code to scan')).getAttribute('src')).toContain('data:image/svg+xml');
  expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeTruthy();

  const code = screen.getByLabelText('Six-digit code');
  fireEvent.change(code, { target: { value: '000 000' } });
  fireEvent.submit(code.closest('form')!);
  expect(await screen.findByText(/This code is not right/)).toBeTruthy();
  expect(screen.getByText('Off')).toBeTruthy();

  fireEvent.change(code, { target: { value: '123 456' } });
  fireEvent.submit(code.closest('form')!);
  expect(await screen.findByText('On')).toBeTruthy();
  expect(security.confirmAuthenticator).toHaveBeenLastCalledWith('factor-1', '123456');
  expect(screen.queryByAltText('QR code to scan')).toBeNull();
});

it('asks before it removes the second step', async () => {
  isOn = true;
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Remove the app' }));
  expect(await screen.findByText('Sign in without a code from now on?')).toBeTruthy();
  expect(security.removeAuthenticator).not.toHaveBeenCalled();
  const buttons = screen.getAllByRole('button', { name: 'Remove the app' });
  fireEvent.click(buttons.at(-1)!);
  await waitFor(() => expect(security.removeAuthenticator).toHaveBeenCalledOnce());
  expect(await screen.findByText('Off')).toBeTruthy();
});

it('takes strong passwords only', async () => {
  open();
  const field = await screen.findByLabelText('New password');
  for (const weak of ['short1A', 'onlysmallletters1', 'NODIGITSatall']) {
    fireEvent.change(field, { target: { value: weak } });
    fireEvent.submit(field.closest('form')!);
    expect(await screen.findByText(/choose a longer password/)).toBeTruthy();
  }
  expect(security.changePassword).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: 'Lantern-River-42' } });
  fireEvent.submit(field.closest('form')!);
  await waitFor(() => expect(security.changePassword).toHaveBeenCalledWith('Lantern-River-42'));
});
