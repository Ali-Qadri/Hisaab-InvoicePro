'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { useSession } from '@/components/AppShell';
import { CodeInput } from '@/components/CodeInput';
import { ErrorAlert, Field } from '@/components/ui';
import { api, ApiError } from '@/lib/api';

const RESEND_SECONDS = 60; // matches EmailVerification::RESEND_SECONDS on the API

export default function VerifyEmail() {
  const { user, refresh } = useSession();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  // A code is sent at signup, so start with the resend button counting down.
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (user.email_verified !== false) {
    return (
      <>
        <div className="pageHead"><div><h1>Email verified</h1><p>{user.email} is verified. You can issue invoices and report to FBR.</p></div></div>
        <button className="b primary" onClick={() => router.push('/dashboard')}>Go to dashboard</button>
      </>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setNotice('');
    if (code.length !== 6) return setError('Enter the 6-digit code from the email.');
    setBusy(true);
    try {
      await api('/email/verify', { method: 'POST', body: { code } });
      await refresh();
      router.push('/dashboard');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  async function resend() {
    setError(''); setNotice(''); setSending(true);
    try {
      const res = await api<{ message: string; retry_after?: number }>('/email/verification-code', { method: 'POST' });
      setNotice(res.message);
      setCode('');
      setWait(res.retry_after ?? RESEND_SECONDS);
    } catch (err) {
      setError((err as Error).message);
      const after = err instanceof ApiError ? (err.body as { retry_after?: number } | null)?.retry_after : undefined;
      if (after) setWait(after);
    } finally { setSending(false); }
  }

  return (
    <>
      <div className="pageHead">
        <div>
          <h1>Verify your email</h1>
          <p>We sent a 6-digit code to <b>{user.email}</b>. It expires in 15 minutes.</p>
        </div>
      </div>
      <form className="card" onSubmit={submit} noValidate style={{ maxWidth: 520 }}>
        <div className="form">
          <Field label="Verification code" hint="Can’t find it? Check your spam or junk folder." full>
            <CodeInput value={code} onValue={(v) => { setCode(v); setError(''); }} aria-invalid={!!error} autoFocus />
          </Field>
        </div>
        <div style={{ marginTop: 16 }}>
          <ErrorAlert message={error} />
          {notice && <div className="alert ok" role="status">{notice}</div>}
          <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            <button className="b primary" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Verify email'}</button>
            <button type="button" className="b ghost" onClick={resend} disabled={sending || wait > 0}>
              {sending ? 'Sending…' : wait > 0 ? `Send a new code (${wait}s)` : 'Send a new code'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
