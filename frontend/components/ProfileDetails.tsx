'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useSession } from '@/components/AppShell';
import { ErrorAlert, Field } from '@/components/ui';
import { api, ApiError, User } from '@/lib/api';

type Form = { name: string; phone: string; city: string; address: string };
const fromUser = (u: User): Form => ({ name: u.name || '', phone: u.phone || '', city: u.city || '', address: u.address || '' });

/** The signed-in user's own name and contact details. Email is shown but not editable: it is the verified sign-in address. */
export default function ProfileDetails() {
  const { user, refresh } = useSession();
  const [form, setForm] = useState<Form>(() => fromUser(user));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setForm(fromUser(user)), [user]);

  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: '' });
    setSaved('');
  };
  const missing = !user.phone || !user.city || !user.address;
  const dirty = JSON.stringify(form) !== JSON.stringify(fromUser(user));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setSaved('');
    const local: Record<string, string> = {};
    if (!form.name.trim()) local.name = 'Enter your name.';
    if (!form.phone.trim()) local.phone = 'Enter a phone number we can reach you on.';
    else if (!/^\+?[0-9\s-]{7,20}$/.test(form.phone.trim())) local.phone = 'Enter a valid phone number, e.g. +92 300 1234567.';
    if (!form.city.trim()) local.city = 'Enter your city.';
    if (!form.address.trim()) local.address = 'Enter your address.';
    if (Object.keys(local).length) { setErrors(local); return; }

    setBusy(true);
    try {
      const d = await api<{ message: string }>('/me', { method: 'PUT', body: form });
      await refresh();
      setSaved(d.message);
    } catch (x) {
      if (x instanceof ApiError && Object.keys(x.fields).length) setErrors(Object.fromEntries(Object.entries(x.fields).map(([k, v]) => [k, v[0]])));
      else setError((x as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>Your details</h2>
      <p className="muted" style={{ marginTop: 0 }}>How we and your team can reach you. Business details for your invoices are in Business profile.</p>
      {missing && !dirty && <div className="alert info">Please add your phone number, city and address.</div>}
      <ErrorAlert message={error} />
      {saved && <div className="alert ok" role="status">{saved}</div>}
      <div className="form">
        <Field label="Full name" error={errors.name}><input value={form.name} onChange={set('name')} autoComplete="name" required aria-invalid={!!errors.name} /></Field>
        <Field label="Email" hint="This is your sign-in email. To change it, contact support."><input value={user.email} disabled readOnly /></Field>
        <Field label="Phone" error={errors.phone}><input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="+92 300 1234567" required aria-invalid={!!errors.phone} /></Field>
        <Field label="City" error={errors.city}><input value={form.city} onChange={set('city')} autoComplete="address-level2" placeholder="e.g. Karachi" required aria-invalid={!!errors.city} /></Field>
        <Field label="Address" error={errors.address} full>
          <textarea rows={2} value={form.address} onChange={set('address')} autoComplete="street-address" placeholder="Shop / office number, building, street, area" required aria-invalid={!!errors.address} />
        </Field>
        <div className="full actions"><button className="b primary" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save details'}</button></div>
      </div>
    </form>
  );
}
