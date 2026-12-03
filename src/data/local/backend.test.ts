import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatInviteCode, type SignUpDetails } from '../accounts';
import type { Role } from '../types';
import { createLocalBackend, DEV_DIRECTORY_KEY, devPatientKey } from './backend';

const PASSWORD = 'made-up-passphrase';

const details = (name: string, role: Role): SignUpDetails => ({
  name,
  email: `${name.toLowerCase()}@example.test`,
  password: PASSWORD,
  role,
  acceptedLimits: true,
});

function memorySession() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

let time: number;
beforeEach(() => {
  time = Date.parse('2026-03-10T09:00:00.000Z');
});

/** One browser tab: its own sign-in over the shared storage. */
function openTab() {
  const backend = createLocalBackend({ session: memorySession(), now: () => new Date(time) });
  let userId: string | null = null;
  backend.accounts.onSessionChange((id) => (userId = id));
  const open = () => backend.openSession(userId!, () => {});
  return { accounts: backend.accounts, userId: () => userId, open };
}

async function person(name: string, role: Role) {
  const tab = openTab();
  await tab.accounts.signUp(details(name, role));
  return { ...tab, session: await tab.open(), id: tab.userId()! };
}

const medication = {
  id: 'med-1',
  name: 'Tablet',
  instructions: '',
  days: [1 as const],
  slots: ['morning' as const],
  active: true,
  createdAt: '2026-03-10T09:00:00.000Z',
};

describe('development accounts', () => {
  it('start with nothing at all', () => {
    expect(openTab().userId()).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it('signs up, out and in again, without keeping the password as typed', async () => {
    const tab = openTab();
    await expect(tab.accounts.signUp(details('Ada', 'patient'))).resolves.toBe('signed_in');
    const id = tab.userId();
    expect(id).not.toBeNull();
    expect(window.localStorage.getItem(DEV_DIRECTORY_KEY)).not.toContain(PASSWORD);

    await tab.accounts.signOut();
    expect(tab.userId()).toBeNull();
    await expect(tab.accounts.signIn('ada@example.test', 'wrong-password')).rejects.toThrow(
      'not right',
    );
    await tab.accounts.signIn(' ADA@example.test ', PASSWORD);
    expect(tab.userId()).toBe(id);
  });

  it.each<[string, Record<string, unknown>]>([
    ['no name', { name: ' ' }],
    ['a bad email', { email: 'nope' }],
    ['a short password', { password: 'short' }],
    ['an unknown role', { role: 'admin' }],
    ['unaccepted limits', { acceptedLimits: false }],
  ])('refuses %s', async (_label, change) => {
    const tab = openTab();
    await expect(
      tab.accounts.signUp({ ...details('Ada', 'patient'), ...change } as SignUpDetails),
    ).rejects.toThrow();
    expect(tab.userId()).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it('allows an email address only once', async () => {
    await person('Ada', 'patient');
    await expect(openTab().accounts.signUp(details('ADA', 'family'))).rejects.toThrow(
      'already exists',
    );
  });

  it('gives a new patient empty data with only themselves', async () => {
    const ada = await person('Ada', 'patient');
    expect(ada.session.store.getState()).toMatchObject({
      users: [{ id: ada.id, role: 'patient', name: 'Ada' }],
      medications: [],
      doses: [],
      checkIns: [],
      alerts: [],
    });
  });
});

describe('linking in development', () => {
  it('shows the patient to family only while linked', async () => {
    const ada = await person('Ada', 'patient');
    const ben = await person('Ben', 'family');
    ada.session.store.update((draft) => void draft.medications.push(medication));
    expect(ben.session.store.getState().medications).toEqual([]);
    expect(ben.session.store.getState().users.map((user) => user.name)).toEqual(['Ben']);

    const listener = vi.fn();
    ben.session.store.subscribe(listener);
    const { code } = await ada.session.family.createInvite();
    await expect(
      ben.session.family.redeemInvite(formatInviteCode(code).toLowerCase()),
    ).resolves.toBe('linked');

    expect(listener).toHaveBeenCalled();
    expect(ben.session.store.getState().users).toEqual([
      { id: ada.id, role: 'patient', name: 'Ada' },
      { id: ben.id, role: 'family', name: 'Ben', patientId: ada.id },
    ]);
    expect(ben.session.store.getState().medications).toEqual([medication]);
    expect(await ada.session.family.listFamily()).toMatchObject([
      { id: ben.id, name: 'Ben', email: 'ben@example.test' },
    ]);

    await ada.session.family.removeFamily(ben.id);
    // What the browser does in the other tabs after one tab writes.
    window.dispatchEvent(new StorageEvent('storage', { key: DEV_DIRECTORY_KEY }));
    expect(ben.session.store.getState().medications).toEqual([]);
    expect(await ada.session.family.listFamily()).toEqual([]);
    ben.session.store.update((draft) => void draft.medications.push({ ...medication, id: 'x' }));
    expect(ada.session.store.getState().medications).toEqual([medication]);
    expect(ben.session.store.getState().users.map((user) => user.name)).toEqual(['Ben']);
  });

  it('keeps patients apart', async () => {
    const ada = await person('Ada', 'patient');
    const cleo = await person('Cleo', 'patient');
    ada.session.store.update((draft) => void draft.medications.push(medication));
    expect(cleo.session.store.getState().medications).toEqual([]);
    expect(window.localStorage.getItem(devPatientKey(cleo.id))).toBeNull();
  });

  it('accepts a code once, until it expires or is replaced or cancelled', async () => {
    const ada = await person('Ada', 'patient');
    const ben = await person('Ben', 'family');
    const dee = await person('Dee', 'family');
    const create = async () => (await ada.session.family.createInvite()).code;

    const replaced = await create();
    await create();
    await expect(ben.session.family.redeemInvite(replaced)).resolves.toBe('invalid_code');

    const cancelled = await create();
    await ada.session.family.cancelInvite();
    await expect(ben.session.family.redeemInvite(cancelled)).resolves.toBe('invalid_code');

    const expired = await create();
    time += 30 * 60_000;
    await expect(ben.session.family.redeemInvite(expired)).resolves.toBe('invalid_code');

    const good = await create();
    await expect(ben.session.family.redeemInvite(good)).resolves.toBe('linked');
    await expect(dee.session.family.redeemInvite(good)).resolves.toBe('invalid_code');
    await expect(ben.session.family.redeemInvite(await create())).resolves.toBe('already_linked');
  });

  it('limits wrong codes to 5 an hour', async () => {
    const ada = await person('Ada', 'patient');
    const ben = await person('Ben', 'family');
    for (let i = 0; i < 5; i += 1) {
      await expect(ben.session.family.redeemInvite('wrong')).resolves.toBe('invalid_code');
    }
    const { code } = await ada.session.family.createInvite();
    await expect(ben.session.family.redeemInvite(code)).resolves.toBe('too_many_attempts');
    time += 60 * 60_000 + 1;
    const later = await ada.session.family.createInvite();
    await expect(ben.session.family.redeemInvite(later.code)).resolves.toBe('linked');
  });

  it('keeps each action to its role', async () => {
    const ada = await person('Ada', 'patient');
    const ben = await person('Ben', 'family');
    await expect(ben.session.family.createInvite()).rejects.toThrow('Only a patient');
    const { code } = await ada.session.family.createInvite();
    await expect(ada.session.family.redeemInvite(code)).resolves.toBe('not_family');
    await ben.session.family.redeemInvite(code);
    await expect(ben.session.family.removeFamily(ben.id)).rejects.toThrow('Only a patient');
  });
});
