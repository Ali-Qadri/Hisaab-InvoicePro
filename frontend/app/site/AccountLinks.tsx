'use client';

import { ReactNode, useEffect, useState } from 'react';

/**
 * Shows `children` (the "Log in" / "Create account" links) to visitors, and a link back into
 * the app to someone who is already signed in. Starts in the signed-out state so the server
 * render and the first client render match; the swap happens after mount.
 */
export function AccountLinks({ children, className = 'mk-btn' }: { children: ReactNode; className?: string }) {
  const [home, setHome] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('hisaab_token')) return;
    let role = '';
    try { role = JSON.parse(localStorage.getItem('hisaab_user') || '{}').role || ''; } catch { /* ignore */ }
    setHome(role === 'super_admin' ? '/super-admin' : '/dashboard');
  }, []);

  if (!home) return <>{children}</>;
  return <a className={className} href={home}>Go to dashboard</a>;
}
