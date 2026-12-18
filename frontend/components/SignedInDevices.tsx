'use client';

import { useCallback, useEffect, useState } from 'react';
import { ErrorAlert } from '@/components/ui';
import { api } from '@/lib/api';

type Device = { id: number; device: string; signed_in_at: string; last_active_at: string; current: boolean };

const when = (iso: string) => {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins} minutes ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} hours ago`;
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Where you're signed in, with a way to sign out a lost phone or a shared computer. */
export default function SignedInDevices() {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<number | 'others' | null>(null);

  const load = useCallback(() => {
    api<{ data: Device[] }>('/sessions').then((r) => setDevices(r.data)).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function signOut(target: number | 'others') {
    setError(''); setNotice(''); setBusy(target);
    try {
      const r = await api<{ message: string }>(target === 'others' ? '/sessions/others' : `/sessions/${target}`, { method: 'DELETE' });
      setNotice(r.message);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(null); }
  }

  const others = devices?.filter((d) => !d.current).length ?? 0;

  return (
    <section className="card" aria-labelledby="dev-h" style={{ marginTop: 'var(--space-lg)' }}>
      <h2 id="dev-h" style={{ marginTop: 0 }}>Signed-in devices</h2>
      <p className="hint" style={{ marginTop: 0 }}>Don’t recognise one? Sign it out, then change your password.</p>
      {!devices ? (
        error ? null : <p className="hint">Loading…</p>
      ) : (
        <ul className="deviceList">
          {devices.map((d) => (
            <li key={d.id}>
              <span>
                <b>{d.device}</b>{d.current && <span className="badge paid" style={{ marginLeft: 8 }}>This device</span>}
                <small>Signed in {when(d.signed_in_at)} · Last active {when(d.last_active_at)}</small>
              </span>
              {!d.current && (
                <button type="button" className="b sm ghost" disabled={busy !== null} onClick={() => signOut(d.id)}>
                  {busy === d.id ? 'Signing out…' : 'Sign out'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {others > 1 && (
        <button type="button" className="b" disabled={busy !== null} onClick={() => signOut('others')}>
          {busy === 'others' ? 'Signing out…' : `Sign out all ${others} other devices`}
        </button>
      )}
      <div style={{ marginTop: error || notice ? 'var(--space-sm)' : 0 }}>
        <ErrorAlert message={error} />
        {notice && <div className="alert ok" role="status">{notice}</div>}
      </div>
    </section>
  );
}
