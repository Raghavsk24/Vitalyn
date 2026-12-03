import { createContext, useContext } from 'react';
import type { Accounts, FamilyLinks } from './accounts';

/** `null` when the website has nowhere to keep accounts. */
export const AccountsContext = createContext<Accounts | null>(null);

export const FamilyLinksContext = createContext<FamilyLinks | null>(null);

/** Usable by signed-out visitors: it needs no data store. */
export function useAccounts(): Accounts | null {
  return useContext(AccountsContext);
}

/** Linking for the signed-in account. */
export function useFamilyLinks(): FamilyLinks {
  const links = useContext(FamilyLinksContext);
  if (!links) throw new Error('This hook must be used by a signed-in screen');
  return links;
}
