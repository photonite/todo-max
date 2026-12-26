"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { OperationOwner, type Operation } from "../../../lib/form-operations/operation-owner";
import { createClient } from "../../../lib/supabase/client";

type Token = { accountId: string; accessToken: string; expiresAt: number };

const Context = createContext<OperationOwner | null>(null);
const noOperations: readonly Operation[] = [];

export function OperationProvider({ children }: { children: React.ReactNode }) {
  const [{ owner, setToken }] = useState(() => {
    let token: Token | null = null;
    return {
      owner: new OperationOwner(() => token),
      setToken: (next: Token | null) => { token = next; },
    };
  });

  useEffect(() => {
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      setToken(session?.user && session.expires_at
        ? { accountId: session.user.id, accessToken: session.access_token, expiresAt: session.expires_at * 1000 }
        : null);
      owner.setAccount(session?.user?.id ?? null);
    });
    return () => {
      subscription.unsubscribe();
      setToken(null);
      owner.setAccount(null);
    };
  }, [owner, setToken]);

  return <Context.Provider value={owner}>{children}</Context.Provider>;
}

export function useOperationOwner() {
  const owner = useContext(Context);
  if (!owner) throw new Error("OperationProvider is missing.");
  return owner;
}

export function useOperations() {
  const owner = useOperationOwner();
  return useSyncExternalStore(owner.subscribe, owner.getSnapshot, () => noOperations);
}
