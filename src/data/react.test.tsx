import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useAppData, useCurrentUser, usePatient, useStore } from './react';
import { createSeedData, SEED_IDS } from './seed';
import { createLocalStorageStore, STORAGE_KEY } from './store';
import { renderWithStore } from './testing';

function Probe() {
  const current = useCurrentUser();
  const patient = usePatient();
  const { settings } = useAppData();
  const store = useStore();
  return (
    <>
      <p>user: {current?.name ?? 'none'}</p>
      <p>patient: {patient?.name ?? 'none'}</p>
      <p>grace: {settings.graceMinutes}</p>
      <button
        onClick={() =>
          store.update((draft) => {
            draft.settings.graceMinutes += 1;
          })
        }
      >
        more
      </button>
    </>
  );
}

describe('data hooks', () => {
  it.each([
    [SEED_IDS.patient, 'Rose Sample'],
    [SEED_IDS.family, 'Daniel Sample'],
  ])('resolves the current user and patient for %s', (userId, name) => {
    renderWithStore(<Probe />, { userId });
    expect(screen.getByText(`user: ${name}`)).toBeInTheDocument();
    expect(screen.getByText('patient: Rose Sample')).toBeInTheDocument();
  });

  it('has no user when signed out', () => {
    renderWithStore(<Probe />);
    expect(screen.getByText('user: none')).toBeInTheDocument();
    expect(screen.getByText('patient: none')).toBeInTheDocument();
  });

  it('re-renders after an update', async () => {
    const { actions } = renderWithStore(<Probe />);
    await actions.click(screen.getByRole('button', { name: 'more' }));
    expect(screen.getByText('grace: 61')).toBeInTheDocument();
  });

  it('re-renders when another tab writes', () => {
    renderWithStore(<Probe />, { store: createLocalStorageStore({ seed: createSeedData }) });
    const otherTab = createLocalStorageStore({ seed: createSeedData });
    act(() => {
      otherTab.update((draft) => {
        draft.settings.graceMinutes = 15;
      });
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    });
    expect(screen.getByText('grace: 15')).toBeInTheDocument();
  });
});
