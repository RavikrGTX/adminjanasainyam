'use client';

import { useEffect, useState } from 'react';
import { UserSession } from './types';

/** Signed-in editor, for the header's account menu. */
export function useCurrentUser(): UserSession | null {
  const [user, setUser] = useState<UserSession | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => !cancelled && data?.user && setUser(data.user))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return user;
}
