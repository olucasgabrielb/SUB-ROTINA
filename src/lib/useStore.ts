'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { read, subscribe, ensureTodayLog } from './clientStore';
import type { UserScope } from './clientStore';

let mounted = false;

export function useStore(): UserScope | null {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (!mounted) {
      mounted = true;
      ensureTodayLog();
    }
    setHydrated(true);
  }, []);

  const snapshot = useSyncExternalStore(
    (cb) => subscribe(cb),
    () => (hydrated ? JSON.stringify(read()) : ''),
    () => ''
  );

  if (!hydrated) return null;
  return JSON.parse(snapshot) as UserScope;
}
