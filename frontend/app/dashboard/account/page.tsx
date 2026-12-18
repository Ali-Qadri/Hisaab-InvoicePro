'use client';

import { ChangeEvent, FormEvent, useState } from 'react';
import { useSession } from '@/components/AppShell';
import { CodeInput, retryAfter, useCountdown } from '@/components/CodeInput';
import ProfilePhoto from '@/components/ProfilePhoto';
import ProfileDetails from '@/components/ProfileDetails';
import SignedInDevices from '@/components/SignedInDevices';
import TwoFactorSettings from '@/components/TwoFactorSettings';
import { isStrongPassword, PasswordInput, PasswordStrength } from '@/components/PasswordField';
import { ErrorAlert, Field } from '@/components/ui';
import { api, ApiError } from '@/lib/api';

const EMPTY = { current_password: '', password: '', password_confirmation: '' };

export default function Account() {
  const { user } = useSession();
  const [form, setForm] = useState(EMPTY);
  // How the user proves it's them: their current password, or a code emailed to them.
  const [proof, setProof] = useState<'password' | 'code'>('password');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useCountdown();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  const personal = [user.name, user.email, user.tenant?.name ?? ''];
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
    setSaved('');
  };

  async function sendCode() {
    setError(''); setSaved(''); setSending(true);
    try {
      const d = await api<{ message: string; retry_after: number }>('/password/code', { method: 'POST' });
      setCodeSent(true); setCode(''); setWait(d.retry_after); setSaved(d.message);
    } catch (err) {
      setError((err as Error).message);
      const after = retryAfter(err);
      if (after) setWait(after);
    } finally { setSending(false); }
  }

  function switchProof(next: 'password' | 'code') {
    setProof(next); setErrors({}); setError(''); setSaved('');
    if (next === 'code' && !codeSent) sendCode();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setSaved('');
    const local: Record<string, string> = {};
    if (proof === 'password' && !form.current_password) local.current_password = 'Enter your current password.';
    if (proof === 'code' && code.length !== 6) local.code = 'Enter the 6-digit code from the email.';
    if (!isStrongPassword(form.password, personal)) local.password = 'Your new password doesn’t meet every rule below yet.';
    else if (proof === 'password' && form.password === form.current_password) local.password = 'Your new password must be different from your current one.';
    if (form.password !== form.password_confirmation) local.password_confirmation = 'The passwords don’t match.';
    if (Object.keys(local).length) { setErrors(local); return; }

    const body = proof === 'password' ? form : { code, password: form.password, password_confirmation: form.password_confirmation };
    setBusy(true);
    try {
      const res = await api<{ message: string }>('/password', { method: 'PUT', body });
      setForm(EMPTY); setCode(''); setCodeSent(false); setProof('password');
      setErrors({});
      setSaved(res.message);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k, v[0]])));
        setError('Please fix the highlighted fields.');
      } else setError((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="pageHead">
        <div>
          <h1>Account &amp; password</h1>
          <p>Signed in as {user.name} ({user.email}).</p>
        </div>
      </div>
      <ProfilePhoto />
      <ProfileDetails />
      <form className="card" onSubmit={submit} noValidate>
        <h2 style={{ marginTop: 0 }}>Change password</h2>
        <p className="hint" style={{ marginTop: 0 }}>Changing your password signs you out on every other device.</p>
        <div className="form">
          {proof === 'password' ? (
            <Field label="Current password" error={errors.current_password} full>
              <PasswordInput name="current_password" autoComplete="current-password" value={form.current_password} onChange={change} aria-invalid={!!errors.current_password} />
              <button type="button" className="textBtn" onClick={() => switchProof('code')}>Forgot it? Email me a code instead</button>
            </Field>
          ) : (
            <Field label="Code from the email" hint={`We sent a 6-digit code to ${user.email}. It expires in 15 minutes.`} error={errors.code} full>
              <CodeInput value={code} onValue={(v) => { setCode(v); setErrors({ ...errors, code: '' }); }} aria-invalid={!!errors.code} />
              <span style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
                <button type="button" className="textBtn" onClick={sendCode} disabled={sending || wait > 0}>{sending ? 'Sending…' : wait > 0 ? `Send a new code (${wait}s)` : 'Send a new code'}</button>
                <button type="button" className="textBtn" onClick={() => switchProof('password')}>Use my current password</button>
              </span>
            </Field>
          )}
          <Field label="New password" error={errors.password}>
            <PasswordInput name="password" autoComplete="new-password" value={form.password} onChange={change} aria-describedby="pw-rules" aria-invalid={!!errors.password} />
          </Field>
          <Field label="Confirm new password" error={errors.password_confirmation}>
            <PasswordInput name="password_confirmation" autoComplete="new-password" value={form.password_confirmation} onChange={change} aria-invalid={!!errors.password_confirmation} />
          </Field>
          {form.password_confirmation && !errors.password_confirmation && (
            <div className="full">
              {form.password === form.password_confirmation
                ? <span className="pwMatch ok">✓ Passwords match</span>
                : <span className="pwMatch">Passwords don’t match yet</span>}
            </div>
          )}
          <PasswordStrength id="pw-rules" password={form.password} personal={personal} />
        </div>
        <div style={{ marginTop: 16 }}>
          <ErrorAlert message={error} />
          {saved && <div className="alert ok" role="status">{saved}</div>}
          <button className="b primary" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
        </div>
      </form>
      <TwoFactorSettings />
      <SignedInDevices />
    </>
  );
}
