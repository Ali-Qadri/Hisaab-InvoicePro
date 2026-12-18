'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { adminUrl, api, clearSession, getToken, homeFor, isAdminHost, siteUrl, User, VERIFY_EMAIL_PATH } from '@/lib/api';

const SessionContext = createContext<{ user: User; refresh: () => Promise<void> } | null>(null);

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside AppShell');
  return ctx;
}

const BUSINESS_NAV: [string, string][] = [
  ['Home', '/dashboard'],
  ['Invoices', '/dashboard/invoices'],
  ['Customers', '/dashboard/customers'],
  ['Products & services', '/dashboard/products'],
  ['Reports', '/dashboard/reports'],
];
const SETTINGS_NAV: [string, string][] = [
  ['Business profile', '/dashboard/business'],
  ['Branches', '/dashboard/branches'],
  ['Suppliers', '/dashboard/suppliers'],
  ['Account & password', '/dashboard/account'],
];

// Line icons for the sidebar, 18px on a 24px grid, drawn in currentColor.
const ICON: Record<string, string> = {
  '/dashboard': 'M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
  '/dashboard/invoices': 'M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M9.5 12.5h6M9.5 16.5h6',
  '/dashboard/customers': 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.8 3.1 2.6 3.5 5.2',
  '/dashboard/products': 'M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  '/dashboard/reports': 'M4 20h16M7 16.5V11M12 16.5V6.5M17 16.5v-3.5',
  '/dashboard/business': 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M2.5 21h19M8 8h3M8 12h3M8 16h3',
  '/dashboard/branches': 'M12 21s6.5-5.7 6.5-11a6.5 6.5 0 0 0-13 0c0 5.3 6.5 11 6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  '/dashboard/suppliers': 'M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7M7 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  '/dashboard/account': 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c.7-4 3.7-6.5 7.5-6.5s6.8 2.5 7.5 6.5',
  '/super-admin': 'M4 20h16M7 16.5V11M12 16.5V6.5M17 16.5v-3.5',
  '/super-admin/accounts': 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M2.5 21h19M8 8h3M8 12h3M8 16h3',
  site: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.5 5.6 12 3z',
};
function Icon({ name }: { name: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={ICON[name]} />
    </svg>
  );
}
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');

/** The user's photo, or their initials when they haven't added one. Decorative: the name is always shown beside it. */
export function Avatar({ user, size }: { user: Pick<User, 'name' | 'avatar'>; size?: number }) {
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.36) } : undefined;
  return user.avatar
    ? <img className="avatar" src={user.avatar} alt="" width={size || 32} height={size || 32} style={style} />
    : <span className="avatar" aria-hidden="true" style={style}>{initials(user.name)}</span>;
}

export default function AppShell({ mode, children }: { mode: 'business' | 'admin'; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  async function refresh() {
    const res = await api<{ user: User }>('/me');
    setUser(res.user);
  }

  useEffect(() => {
    // The admin panel lives only on admin.example.com, and business workspaces only on the main site.
    if ((mode === 'admin') !== isAdminHost()) {
      window.location.replace(mode === 'admin' ? adminUrl('/login/') : siteUrl('/login/'));
      return;
    }
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api<{ user: User }>('/me')
      .then(({ user }) => {
        const wantsAdmin = mode === 'admin';
        if (wantsAdmin !== (user.role === 'super_admin')) {
          router.replace(homeFor(user));
          return;
        }
        setUser(user);
      })
      .catch(() => {
        clearSession();
        router.replace('/login');
      });
  }, [mode, router]);

  useEffect(() => setOpen(false), [pathname]);

  // The mobile drawer: focus moves into it on open, Escape closes it, and focus returns to the menu button.
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeMenu();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function closeMenu() {
    setOpen(false);
    menuBtn.current?.focus();
  }

  async function signOut() {
    try {
      await api('/logout', { method: 'POST' });
    } catch {
      /* token may already be invalid */
    }
    clearSession();
    router.replace('/login');
  }

  if (!user) return <div className="app"><div className="center" style={{ gridColumn: '1 / -1' }}>Loading your workspace…</div></div>;

  const here = pathname.replace(/\/$/, '') || '/';
  const isActive = (href: string) => (href === '/dashboard' || href === '/super-admin' ? here === href : here.startsWith(href));
  // New businesses can reach only their account settings until an admin approves them.
  const awaitingApproval = mode === 'business' && user.tenant?.status === 'pending'
    && !['/dashboard/account', VERIFY_EMAIL_PATH].includes(here);
  const link = ([label, href]: [string, string]) => (
    <Link key={href} href={href} className={isActive(href) ? 'active' : ''} aria-current={isActive(href) ? 'page' : undefined} onClick={() => setOpen(false)}>
      <Icon name={href} />
      {label}
    </Link>
  );

  return (
    <SessionContext.Provider value={{ user, refresh }}>
      <div className="app js">
        {open && <div className="scrim" onClick={closeMenu} aria-hidden="true" />}
        <aside id="app-menu" className={'side' + (open ? ' open' : '')} aria-label="Main navigation">
          <div className="sideHead">
            <Link href={homeFor(user)} className="logo" aria-label="Hisaab home" onClick={() => setOpen(false)}><img src="/brand/logo-on-light.png" alt="Hisaab" width="490" height="146" /></Link>
            <button ref={closeBtn} type="button" className="sideClose" onClick={closeMenu} aria-label="Close menu">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
          {mode === 'business' ? (
            <>
              <nav>{BUSINESS_NAV.map(link)}</nav>
              <div className="navLabel">Settings</div>
              <nav>{SETTINGS_NAV.map(link)}</nav>
            </>
          ) : (
            <nav>{link(['Overview', '/super-admin'])}{link(['Accounts', '/super-admin/accounts'])}</nav>
          )}
          <div className="foot">
            <a className="siteLink" href={mode === 'admin' ? siteUrl('/') : '/'}><Icon name="site" />View website</a>
            <div className="userChip">
              <Avatar user={user} />
              <span><b>{user.name}</b><small>Signed in as {user.email}</small></span>
            </div>
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <button ref={menuBtn} type="button" className="menuBtn" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="app-menu">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M2 4.5h14M2 9h14M2 13.5h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
            <span className="biz">{mode === 'admin' ? 'Platform admin' : user.tenant?.name}</span>
            {user.tenant && user.tenant.status !== 'active' && <span className={'badge ' + user.tenant.status}>{user.tenant.status === 'pending' ? 'Awaiting approval' : user.tenant.status}</span>}
            <span className="spacer" />
            <span className="who"><Avatar user={user} />{user.name}</span>
            <button className="b sm ghost" onClick={signOut}>Sign out</button>
          </header>
          <main className="content">
            {user.email_verified === false && here !== VERIFY_EMAIL_PATH && !awaitingApproval && (
              <div className="alert info verifyBanner" role="status">
                <span>Verify your email to issue invoices and report to FBR. We sent a 6-digit code to <b>{user.email}</b>.</span>
                <Link href={VERIFY_EMAIL_PATH} className="b sm">Enter code</Link>
              </div>
            )}
            {awaitingApproval ? <AwaitingApproval user={user} /> : children}
          </main>
        </div>
      </div>
    </SessionContext.Provider>
  );
}

/** Shown in place of every business page until a platform admin approves the new account. */
function AwaitingApproval({ user }: { user: User }) {
  return (
    <section className="card awaiting" aria-labelledby="awaiting-title">
      <span className="awaitingIcon" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      </span>
      <h1 id="awaiting-title">Your account is waiting for approval</h1>
      <p>Thanks for signing up{user.tenant ? <> <b>{user.tenant.name}</b></> : null}. Our team reviews every new business before invoicing and the other features open up. This usually takes less than one working day.</p>
      <p>We’ll email <b>{user.email}</b> as soon as you’re approved.</p>
      <ol className="awaitingSteps">
        <li className="done"><b>Account created</b><span>Your signup is with our team.</span></li>
        <li className={user.email_verified ? 'done' : 'now'}>
          <b>Verify your email</b>
          {user.email_verified ? <span>Done.</span> : <span>Enter the 6-digit code we emailed you. <Link href={VERIFY_EMAIL_PATH}>Enter code</Link></span>}
        </li>
        <li className={user.email_verified ? 'now' : ''}><b>Approval by Hisaab</b><span>You’ll get an email when it’s done.</span></li>
      </ol>
      <p className="muted">Meanwhile you can update your photo and password in <Link href="/dashboard/account">Account &amp; password</Link>. Questions? Write to <a href="mailto:support@example.com">support@example.com</a>.</p>
    </section>
  );
}
