// The signed-in screens load on demand; loading them first keeps slow runs from timing out.
beforeAll(() => import('./App'));

/** Phone numbers, account deletion and password reset, through the whole website. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { AccountBackend, Accounts, SignUpDetails } from '@/data';
import { createLocalBackend, DEV_DIRECTORY_KEY } from '@/data/local/backend';
import { AccountsApp } from './AccountsApp';

const details = (role: SignUpDetails['role']): SignUpDetails => ({
  name: role === 'patient' ? 'Ada' : 'Ben',
  email: `${role}@example.test`,
  password: 'made-up-passphrase',
  role,
  acceptedLimits: true,
});

function open(path: string, backend: AccountBackend) {
  window.history.replaceState(null, '', path);
  render(<AccountsApp backend={backend} />);
  return userEvent.setup();
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

/** A patient with a linked family member, who is the one signed in. */
async function linkedFamily() {
  const backend = createLocalBackend();
  let userId = '';
  backend.accounts.onSessionChange((id) => (userId = id ?? ''));
  await backend.accounts.signUp(details('patient'));
  const { code } = await (await backend.openSession(userId, () => {})).family.createInvite();
  await backend.accounts.signUp(details('family'));
  await (await backend.openSession(userId, () => {})).family.redeemInvite(code);
  return backend;
}

describe('a family phone number', () => {
  it('needs agreement, then is saved and can be removed', async () => {
    const actions = open('/family', await linkedFamily());

    await actions.type(await screen.findByLabelText('Phone number', {}, { timeout: 10_000 }), '+1 202 555 0142');
    await actions.click(screen.getByRole('button', { name: 'Save number' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tick the box');

    await actions.click(screen.getByRole('checkbox'));
    await actions.click(screen.getByRole('button', { name: 'Save number' }));
    expect(await screen.findByText('+12025550142')).toBeInTheDocument();

    await actions.click(screen.getByRole('button', { name: 'Remove number' }));
    expect(await screen.findByText(/Add it so the patient can call you/)).toBeInTheDocument();
  });
});

describe('deleting an account', () => {
  it('asks first, removes the account and signs out', async () => {
    const actions = open('/family', await linkedFamily());

    await actions.click(await screen.findByRole('button', { name: 'Signed in as Ben' }));
    await actions.click(screen.getByRole('menuitem', { name: 'Delete account' }));
    await actions.click(screen.getByRole('button', { name: 'Delete forever' }));

    await vi.waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Signed in as Ben' })).not.toBeInTheDocument(),
    );
    expect(window.localStorage.getItem(DEV_DIRECTORY_KEY)).not.toContain('family@example.test');
  });
});

describe('password reset', () => {
  const backend = (signedInAs: string | null, passwordReset?: Accounts['passwordReset']) =>
    ({
      accounts: {
        onSessionChange(listener: (id: string | null) => void) {
          listener(signedInAs);
          return () => {};
        },
        passwordReset,
      },
    }) as unknown as AccountBackend;

  it('is reached from sign-in and answers the same for any address', async () => {
    const request = vi.fn(async () => {});
    const actions = open('/login', backend(null, { request, setPassword: vi.fn() }));

    await actions.click(await screen.findByRole('link', { name: 'Forgot password?' }));
    await actions.type(screen.getByLabelText('Email'), 'nobody@example.test');
    await actions.click(screen.getByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByRole('status')).toHaveTextContent('If an account uses');
    expect(request).toHaveBeenCalledWith('nobody@example.test');
  });

  it('says when the website cannot send email', async () => {
    open('/forgot-password', createLocalBackend());
    expect(await heading('Reset your password')).toBeInTheDocument();
    expect(screen.getByText(/not available here/)).toBeInTheDocument();
  });

  it('explains a link that did not work and offers another', async () => {
    open(
      '/reset-password#error_code=otp_expired',
      backend(null, { request: vi.fn(), setPassword: vi.fn() }),
    );
    expect(await screen.findByText(/expired or been used/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Send a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });
});
