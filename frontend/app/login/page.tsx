'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { adminUrl, api, discardSession, homeFor, isAdminHost, RESET_EMAIL_KEY, saveSession, User } from '@/lib/api';
import { PasswordInput } from '@/components/PasswordField';
import { CodeInput, retryAfter, useCountdown } from '@/components/CodeInput';

type Session = { token: string; user: User };
type Challenge = { two_factor: true; challenge: string; email: string; retry_after?: number };

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  // Second step, for accounts with two-factor sign-in on.
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState('');
  const [wait, setWait] = useCountdown();
  // The admin panel (admin.example.com) shares this page; known only after load, to match the static HTML.
  const [staff, setStaff] = useState(false);

  useEffect(() => {
    setStaff(isAdminHost());
    const q = new URLSearchParams(window.location.search);
    if (q.get('staff')) setNotice('Staff accounts sign in here, on the admin panel.');
    if (q.get('expired')) setNotice('Your session has ended. Please log in again.');
    if (q.get('reset')) setNotice('Password changed. Log in with your new password.');
  }, []);

  async function finish(d: Session) {
    // Staff use the admin panel's own address; business accounts use the main site. Each keeps its own sign-in.
    const isStaff = d.user.role === 'super_admin';
    if (isStaff !== isAdminHost()) {
      await discardSession(d.token);
      if (isStaff) {
        window.location.href = adminUrl('/login/?staff=1');
        return;
      }
      setChallenge(null); setCode(''); setPassword(''); setBusy(false);
      setError('This sign-in is for Hisaab staff only. Business accounts sign in on the main website.');
      return;
    }
    saveSession(d.token, d.user);
    window.location.href = homeFor(d.user);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const d = await api<Session | Challenge>('/login', { method: 'POST', body: { email, password } });
      if ('two_factor' in d) {
        setChallenge(d);
        setWait(d.retry_after || 60);
        setBusy(false);
        return;
      }
      finish(d);
    } catch (x) {
      setError((x as Error).message);
      setBusy(false);
    }
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setError(''); setNotice('');
    if (code.length !== 6) return setError('Enter the 6-digit code from the email.');
    setBusy(true);
    try {
      finish(await api<Session>('/login/two-factor', { method: 'POST', body: { challenge: challenge.challenge, code } }));
    } catch (x) {
      setError((x as Error).message);
      setBusy(false);
    }
  }

  async function resend() {
    if (!challenge) return;
    setError(''); setNotice('');
    try {
      const d = await api<{ message: string; retry_after: number }>('/login/two-factor/resend', { method: 'POST', body: { challenge: challenge.challenge } });
      setNotice(d.message); setCode(''); setWait(d.retry_after);
    } catch (x) {
      setError((x as Error).message);
      const after = retryAfter(x);
      if (after) setWait(after);
    }
  }

  function startOver() {
    setChallenge(null); setCode(''); setPassword(''); setError(''); setNotice('');
  }

  const noticeBox = notice && <p className="full authNotice" role="status">{notice}</p>;

  return (
    <main className="auth">
      <section className="authBrand">
        <Link className="brand" href="/" aria-label="Hisaab Pakistan home"><img src="/brand/logo-on-dark.png" alt="Hisaab" width="551" height="181" /><small>PAKISTAN</small></Link>
        <h1>Everything connected.<br /><em>Every number clear.</em></h1>
        <p>Create invoices, track who owes you, and see your sales and tax at a glance.</p>
        <p className="authNote">Your business command centre.</p>
      </section>
      <section className="authPanel">
        {staff ? <span /> : <Link href="/">Back to website</Link>}
        <img className="authLogo" src="/brand/logo-on-light.png" alt="Hisaab" width="490" height="146" />
        {challenge ? (
          <>
            <h2>Enter your sign-in code</h2>
            <p className="muted">Two-factor sign-in is on for this account. We emailed a 6-digit code to <b>{challenge.email}</b>. It expires in 15 minutes.</p>
            <form onSubmit={submitCode} className="formGrid" noValidate>
              {noticeBox}
              <label className="full">Sign-in code
                <CodeInput value={code} onValue={(v) => { setCode(v); setError(''); }} aria-invalid={!!error} autoFocus />
              </label>
              {error && <p className="error full" role="alert" style={{ margin: 0 }}>{error}</p>}
              <button className="btn full" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Log in'}</button>
              <p className="full authLinks">
                <button type="button" className="linkBtn" onClick={resend} disabled={wait > 0}>{wait > 0 ? `Send a new code (${wait}s)` : 'Send a new code'}</button>
                <button type="button" className="linkBtn" onClick={startOver}>Use a different account</button>
              </p>
            </form>
            <small className="fine">Can’t find the email? Check your spam or junk folder.</small>
          </>
        ) : (
          <>
            <h2>{staff ? 'Admin sign-in' : 'Welcome back'}</h2>
            <p className="muted">{staff ? 'For Hisaab staff only.' : 'Log in to your Hisaab workspace.'}</p>
            <form onSubmit={submit} className="formGrid" noValidate={false}>
              {noticeBox}
              <label className="full">Email
                <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" />
              </label>
              <label className="full">
                <span className="labelRow">Password <Link href="/forgot-password" onClick={() => sessionStorage.setItem(RESET_EMAIL_KEY, email)}>Forgot password?</Link></span>
                <PasswordInput autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {error && <p className="error full" role="alert" style={{ margin: 0 }}>{error}</p>}
              <button className="btn full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
            </form>
            {!staff && <p className="muted">New to Hisaab? <Link href="/signup">Create an account</Link></p>}
          </>
        )}
      </section>
    </main>
  );
}
