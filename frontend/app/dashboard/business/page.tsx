'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useSession } from '@/components/AppShell';
import FbrSettings from '@/components/FbrSettings';
import { ErrorAlert, Field, Loading } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { PROVINCES } from '@/lib/format';

const KEYS = ['legal_name', 'display_name', 'ntn', 'strn', 'email', 'phone', 'province', 'city', 'address', 'website'] as const;
type Form = Record<(typeof KEYS)[number], string>;

export default function Business() {
  const { user, refresh } = useSession();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const canEdit = user.role === 'business_admin';

  useEffect(() => {
    api<Record<string, string | null>>('/business')
      .then((b) => setForm(Object.fromEntries(KEYS.map((k) => [k, b[k] ?? ''])) as Form))
      .catch((e) => setError(e.message));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true); setErrors({}); setError(''); setSaved(false);
    const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]));
    try {
      await api('/business', { method: 'PUT', body });
      setSaved(true);
      refresh();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k, v[0]])));
        setError('Please fix the highlighted fields.');
      } else setError((err as Error).message);
    } finally { setBusy(false); }
  }

  if (!form) return error ? <ErrorAlert message={error} /> : <Loading rows={6} />;
  const input = (k: keyof Form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={form[k]} disabled={!canEdit} aria-invalid={!!errors[k]} onChange={(e) => { setForm({ ...form, [k]: e.target.value }); setSaved(false); }} {...props} />
  );

  return (
    <>
      <div className="pageHead">
        <div>
          <h1>Business profile</h1>
          <p>These details appear on every invoice you issue.</p>
        </div>
      </div>
      {!canEdit && <div className="alert info">Only the business administrator can change these details.</div>}
      <form className="card" onSubmit={submit} noValidate>
        <div className="form">
          <Field label="Registered (legal) name" error={errors.legal_name} full>{input('legal_name', { required: true })}</Field>
          <Field label="Trading name" hint="Shown on invoices if different" error={errors.display_name}>{input('display_name')}</Field>
          <Field label="NTN" hint="e.g. 1234567-8" error={errors.ntn}>{input('ntn', { placeholder: '1234567-8' })}</Field>
          <Field label="STRN" hint="13 digits, if sales-tax registered" error={errors.strn}>{input('strn')}</Field>
          <Field label="Phone" error={errors.phone}>{input('phone', { type: 'tel' })}</Field>
          <Field label="Email" error={errors.email}>{input('email', { type: 'email' })}</Field>
          <Field label="Website" error={errors.website}>{input('website', { type: 'url', placeholder: 'https://' })}</Field>
          <Field label="Province" error={errors.province}>
            <select value={form.province} disabled={!canEdit} onChange={(e) => setForm({ ...form, province: e.target.value })}>
              <option value="">Choose…</option>
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="City" error={errors.city}>{input('city')}</Field>
          <Field label="Address" error={errors.address} full>
            <textarea rows={2} value={form.address} disabled={!canEdit} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
        </div>
        <div style={{ marginTop: 16 }}>
          <ErrorAlert message={error} />
          {saved && <div className="alert ok" role="status">Saved. New invoices will use these details.</div>}
          {canEdit && <button className="b primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>}
        </div>
      </form>
      <FbrSettings canEdit={canEdit} />
    </>
  );
}
