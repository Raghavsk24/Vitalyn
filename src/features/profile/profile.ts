/**
 * The patient's own details and medical documents. Kept in this browser only:
 * the database has no tables for them yet.
 */
import { useMemo, useSyncExternalStore } from 'react';

export interface ProfileDocument {
  id: string;
  name: string;
  size: number;
  addedAt: string;
}

export interface Profile {
  name: string;
  location: string;
  age: string;
  history: string;
  documents: ProfileDocument[];
  /** True once the welcome questions were finished or skipped. */
  onboarded: boolean;
}

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

const EMPTY: Profile = {
  name: '',
  location: '',
  age: '',
  history: '',
  documents: [],
  onboarded: false,
};

export const profileKey = (userId: string) => `vitalyn.profile.${userId}`;

const listeners = new Set<() => void>();
const emit = () => [...listeners].forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function parse(raw: string | null): Profile {
  try {
    const value = JSON.parse(raw ?? 'null') as Partial<Profile> | null;
    return {
      ...EMPTY,
      ...value,
      documents: Array.isArray(value?.documents) ? value.documents : [],
    };
  } catch {
    return EMPTY;
  }
}

export const loadProfile = (userId: string) =>
  parse(window.localStorage.getItem(profileKey(userId)));

export function saveProfile(userId: string, changes: Partial<Profile>) {
  window.localStorage.setItem(
    profileKey(userId),
    JSON.stringify({ ...loadProfile(userId), ...changes }),
  );
  emit();
}

export function useProfile(userId: string): Profile {
  const raw = useSyncExternalStore(subscribe, () =>
    window.localStorage.getItem(profileKey(userId)),
  );
  return useMemo(() => parse(raw), [raw]);
}

// File contents live in IndexedDB; without it they last until the page closes.
const memory = new Map<string, Blob>();
const hasDatabase = () => typeof indexedDB !== 'undefined';

function files<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const opening = indexedDB.open('vitalyn-files', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('files');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction('files', mode);
      const request = run(transaction.objectStore('files'));
      transaction.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

export async function addDocument(userId: string, file: File) {
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error(`${file.name} is larger than 10 MB.`);
  const id = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (hasDatabase()) await files('readwrite', (store) => store.put(file, id));
  else memory.set(id, file);
  const added = { id, name: file.name, size: file.size, addedAt: new Date().toISOString() };
  saveProfile(userId, { documents: [...loadProfile(userId).documents, added] });
}

export async function readDocument(id: string): Promise<Blob | undefined> {
  if (!hasDatabase()) return memory.get(id);
  return files<Blob | undefined>('readonly', (store) => store.get(id));
}

async function forget(id: string) {
  if (hasDatabase()) await files('readwrite', (store) => store.delete(id));
  else memory.delete(id);
}

export async function removeDocument(userId: string, id: string) {
  await forget(id);
  saveProfile(userId, {
    documents: loadProfile(userId).documents.filter((item) => item.id !== id),
  });
}

export async function clearProfile(userId: string) {
  const { documents } = loadProfile(userId);
  window.localStorage.removeItem(profileKey(userId));
  emit();
  await Promise.all(documents.map((item) => forget(item.id).catch(() => {})));
}
