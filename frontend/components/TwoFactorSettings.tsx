'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useSession } from '@/components/AppShell';
import { PasswordInput } from '@/components/PasswordField';
import { ErrorAlert, Field } from '@/components/ui';
import { api, ApiError, VERIFY_EMAIL_PATH } from '@/lib/api';

/** Turn two-factor sign-in (an emailed code at every login) on or off. Needs the current password. */
export default function TwoFactorSettings() {
  const { user, refresh } = useSession();
  const on = !!user.two_factor_enabled;
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setFieldError(''); setNotice('');
    if (!password) return setFieldError('Enter your password to confirm.');
    setBusy(true);
    try {
      const d = await api<{ message: string }>('/two-factor', { method: 'PUT', body: { enabled: !on, password } });
      await refresh();
      setNotice(d.message); setConfirming(false); setPassword('');
    } catch (err) {
      if (err instanceof ApiError && err.fields.password) setFieldError(err.fields.password[0]);
      else setError((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <section className="card" aria-labelledby="tfa-h" style={{ marginTop: 'var(--space-lg)' }}>
      <h2 id="tfa-h" style={{ marginTop: 0 }}>Two-factor sign-in <span className={'badge ' + (on ? 'paid' : 'draft')}>{on ? 'On' : 'Off'}</span></h2>
      <p className="hint" style={{ marginTop: 0 }}>
        {on
          ? `Each time you log in, we email a 6-digit code to ${user.email}. Someone who learns your password still can’t get in without your inbox.`
          : 'Add a second step to logging in: after your password, enter a 6-digit code we email you. Someone who learns your password still can’t get in without your inbox.'}
      </p>

      {user.email_verified === false && !on ? (
        <div className="alert info">Verify your email first, so sign-in codes reach you. <Link href={VERIFY_EMAIL_PATH}>Enter code</Link></div>
      ) : confirming ? (
        <form onSubmit={submit} noValidate>
          <div className="form">
            <Field label={on ? 'Enter your password to turn it off' : 'Enter your password to turn it on'} error={fieldError} full>
              <PasswordInput autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setFieldError(''); }} aria-invalid={!!fieldError} autoFocus />
            </Field>
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            <button className={'b ' + (on ? '' : 'primary')} disabled={busy}>{busy ? 'Saving…' : on ? 'Turn off two-factor sign-in' : 'Turn on two-factor sign-in'}</button>
            <button type="button" className="b ghost" onClick={() => { setConfirming(false); setPassword(''); setFieldError(''); setError(''); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={'b ' + (on ? '' : 'primary')} onClick={() => { setConfirming(true); setNotice(''); }}>
          {on ? 'Turn off' : 'Turn on two-factor sign-in'}
        </button>
      )}
      <div style={{ marginTop: error || notice ? 'var(--space-sm)' : 0 }}>
        <ErrorAlert message={error} />
        {notice && <div className="alert ok" role="status">{notice}</div>}
      </div>
    </section>
  );
}
