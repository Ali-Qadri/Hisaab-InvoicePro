'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { api, ApiError, RESET_EMAIL_KEY } from '@/lib/api';
import { isStrongPassword, PasswordInput, PasswordStrength } from '@/components/PasswordField';
import { CodeInput, retryAfter, useCountdown } from '@/components/CodeInput';

export default function ForgotPassword() {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown();

  useEffect(() => {
    const saved = sessionStorage.getItem(RESET_EMAIL_KEY);
    if (saved) setEmail(saved);
    sessionStorage.removeItem(RESET_EMAIL_KEY);
  }, []);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setError(''); setNotice(''); setErrors({});
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErrors({ email: 'Enter the email address you log in with.' });
    setBusy(true);
    try {
      const d = await api<{ message: string; retry_after: number }>('/password/forgot', { method: 'POST', body: { email: email.trim() } });
      setNotice(d.message); setWait(d.retry_after); setStep('reset'); setCode('');
    } catch (x) {
      setError((x as Error).message);
      const after = retryAfter(x);
      if (after) setWait(after);
    } finally { setBusy(false); }
  }

  async function reset(e: FormEvent) {
    e.preventDefault();
    setError(''); setNotice('');
    const local: Record<string, string> = {};
    if (code.length !== 6) local.code = 'Enter the 6-digit code from the email.';
    if (!isStrongPassword(password, [email])) local.password = 'Your new password doesn’t meet every rule below yet.';
    if (password !== confirm) local.password_confirmation = 'The passwords don’t match.';
    if (Object.keys(local).length) return setErrors(local);

    setBusy(true); setErrors({});
    try {
      await api('/password/reset', { method: 'POST', body: { email: email.trim(), code, password, password_confirmation: confirm } });
      window.location.href = '/login?reset=1';
    } catch (x) {
      if (x instanceof ApiError && Object.keys(x.fields).length) setErrors(Object.fromEntries(Object.entries(x.fields).map(([k, v]) => [k, v[0]])));
      else setError((x as Error).message);
      setBusy(false);
    }
  }

  const err = (k: string) => errors[k] && <span className="error" role="alert" style={{ fontWeight: 500 }}>{errors[k]}</span>;

  return (
    <main className="auth">
      <section className="authBrand">
        <Link className="brand" href="/" aria-label="Hisaab Pakistan home"><img src="/brand/logo-on-dark.png" alt="Hisaab" width="551" height="181" /><small>PAKISTAN</small></Link>
        <h1>Locked out?<br /><em>Back in a minute.</em></h1>
        <p>We’ll email you a code so you can choose a new password.</p>
      </section>
      <section className="authPanel">
        <Link href="/login">Back to log in</Link>
        <img className="authLogo" src="/brand/logo-on-light.png" alt="Hisaab" width="490" height="146" />
        {step === 'email' ? (
          <>
            <h2>Reset your password</h2>
            <p className="muted">Enter the email you log in with. We’ll send you a 6-digit code.</p>
            <form onSubmit={sendCode} className="formGrid" noValidate>
              <label className="full">Email
                <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" aria-invalid={!!errors.email} autoFocus />{err('email')}
              </label>
              {error && <p className="error full" role="alert" style={{ margin: 0 }}>{error}</p>}
              <button className="btn full" disabled={busy}>{busy ? 'Sending…' : 'Send code'}</button>
            </form>
          </>
        ) : (
          <>
            <h2>Choose a new password</h2>
            <p className="muted">Enter the code sent to <b>{email.trim()}</b> and your new password. This signs you out on every device.</p>
            <form onSubmit={reset} className="formGrid" noValidate>
              {notice && <p className="full authNotice" role="status">{notice}</p>}
              <label className="full">Code from the email
                <CodeInput value={code} onValue={(v) => { setCode(v); setErrors({ ...errors, code: '' }); }} aria-invalid={!!errors.code} autoFocus />{err('code')}
              </label>
              <label>New password<PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="pw-rules" aria-invalid={!!errors.password} />{err('password')}</label>
              <label>Confirm new password<PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!errors.password_confirmation} />{err('password_confirmation')}
                {confirm && !errors.password_confirmation && (password === confirm
                  ? <span className="pwMatch ok">✓ Passwords match</span>
                  : <span className="pwMatch">Passwords don’t match yet</span>)}
              </label>
              <PasswordStrength id="pw-rules" password={password} personal={[email]} />
              {error && <p className="error full" role="alert" style={{ margin: 0 }}>{error}</p>}
              <button className="btn full" disabled={busy}>{busy ? 'Saving…' : 'Set new password'}</button>
              <p className="full authLinks">
                <button type="button" className="linkBtn" onClick={() => sendCode()} disabled={wait > 0 || busy}>{wait > 0 ? `Send a new code (${wait}s)` : 'Send a new code'}</button>
                <button type="button" className="linkBtn" onClick={() => { setStep('email'); setErrors({}); setError(''); setNotice(''); }}>Use a different email</button>
              </p>
            </form>
            <small className="fine">No email? Check your spam folder, and that this is the address you signed up with.</small>
          </>
        )}
      </section>
    </main>
  );
}
