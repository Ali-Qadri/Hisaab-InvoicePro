'use client';

import Link from 'next/link';
import { ChangeEvent, FormEvent, useState } from 'react';
import { api, ApiError, homeFor, saveSession, User, VERIFY_EMAIL_PATH } from '@/lib/api';
import { PROVINCES } from '@/lib/format';
import { isStrongPassword, PasswordInput, PasswordStrength } from '@/components/PasswordField';
import { TERMS_EFFECTIVE, TERMS_SECTIONS } from '../site/terms';

const EMPTY = { business_name: '', name: '', email: '', phone: '', province: 'Sindh', city: '', address: '', password: '', password_confirmation: '', terms: false };

export default function Signup() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const t = e.target;
    setForm({ ...form, [t.name]: t instanceof HTMLInputElement && t.type === 'checkbox' ? t.checked : t.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const personal = [form.name, form.email, form.business_name];

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const local: Record<string, string> = {};
    const missing: [keyof typeof form, string][] = [
      ['business_name', 'Enter your business name.'], ['name', 'Enter your name.'], ['email', 'Enter your email address.'],
      ['phone', 'Enter a phone number we can reach you on.'], ['city', 'Enter your city.'], ['address', 'Enter your address.'],
    ];
    for (const [k, msg] of missing) if (!String(form[k]).trim()) local[k] = msg;
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) local.email = 'Enter a valid email address, e.g. name@company.com.';
    if (form.phone.trim() && !/^\+?[0-9\s-]{7,20}$/.test(form.phone.trim())) local.phone = 'Enter a valid phone number, e.g. +92 300 1234567.';
    if (!isStrongPassword(form.password, personal)) local.password = 'Your password doesn’t meet every rule below yet.';
    if (form.password !== form.password_confirmation) local.password_confirmation = 'The passwords don’t match.';
    if (!form.terms) local.terms = 'Please read and accept the Terms and conditions to continue.';
    if (Object.keys(local).length) { setErrors(local); setError('Please fix the highlighted fields.'); return; }

    setBusy(true);
    try {
      const d = await api<{ token: string; user: User }>('/register', { method: 'POST', body: form });
      saveSession(d.token, d.user);
      window.location.href = d.user.email_verified === false ? VERIFY_EMAIL_PATH : homeFor(d.user);
    } catch (x) {
      if (x instanceof ApiError && Object.keys(x.fields).length) {
        setErrors(Object.fromEntries(Object.entries(x.fields).map(([k, v]) => [k, v[0]])));
        setError('Please fix the highlighted fields.');
      } else setError((x as Error).message);
      setBusy(false);
    }
  }

  const err = (k: string) => errors[k] && <span className="error" role="alert" style={{ fontWeight: 500 }}>{errors[k]}</span>;

  return (
    <main className="auth">
      <section className="authBrand">
        <Link className="brand" href="/" aria-label="Hisaab Pakistan home"><img src="/brand/logo-on-dark.png" alt="Hisaab" width="551" height="181" /><small>PAKISTAN</small></Link>
        <h1>Run your business.<br /><em>Not your paperwork.</em></h1>
        <p>Professional sales tax invoices, payment tracking and simple reports. Set up in two minutes.</p>
        <p className="authNote">Karachi-first, Pakistan-wide.</p>
      </section>
      <section className="authPanel">
        <Link href="/">Back to website</Link>
        <img className="authLogo" src="/brand/logo-on-light.png" alt="Hisaab" width="490" height="146" />
        <h2>Create your account</h2>
        <p className="muted">Free to start. You can add your NTN and other business details after signing up.</p>
        <form onSubmit={submit} className="formGrid" noValidate>
          <label>Business name<input name="business_name" required aria-invalid={!!errors.business_name} autoComplete="organization" value={form.business_name} onChange={change} placeholder="e.g. Ahmed Traders" />{err('business_name')}</label>
          <label>Your name<input name="name" required aria-invalid={!!errors.name} autoComplete="name" value={form.name} onChange={change} />{err('name')}</label>
          <label>Email<input type="email" name="email" required aria-invalid={!!errors.email} autoComplete="email" value={form.email} onChange={change} placeholder="name@company.com" />{err('email')}</label>
          <label>Phone<input type="tel" name="phone" required autoComplete="tel" aria-invalid={!!errors.phone} value={form.phone} onChange={change} placeholder="+92 300 1234567" />{err('phone')}</label>
          <label>Province / region
            <select name="province" value={form.province} onChange={change}>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select>{err('province')}
          </label>
          <label>City<input name="city" required autoComplete="address-level2" aria-invalid={!!errors.city} value={form.city} onChange={change} placeholder="e.g. Karachi" />{err('city')}</label>
          <label className="full">Address
            <textarea name="address" required rows={2} autoComplete="street-address" aria-invalid={!!errors.address} value={form.address} onChange={change} placeholder="Shop / office number, building, street, area" />{err('address')}
          </label>
          <label>Password<PasswordInput name="password" required autoComplete="new-password" value={form.password} onChange={change} aria-describedby="pw-rules" aria-invalid={!!errors.password} />{err('password')}</label>
          <label>Confirm password<PasswordInput name="password_confirmation" required autoComplete="new-password" value={form.password_confirmation} onChange={change} aria-invalid={!!errors.password_confirmation} />{err('password_confirmation')}
            {form.password_confirmation && !errors.password_confirmation && (form.password === form.password_confirmation
              ? <span className="pwMatch ok">✓ Passwords match</span>
              : <span className="pwMatch">Passwords don’t match yet</span>)}
          </label>
          <PasswordStrength id="pw-rules" password={form.password} personal={personal} />
          <section className="termsBox full" aria-labelledby="terms-title">
            <header>
              <h3 id="terms-title">Terms and conditions</h3>
              <a href="/terms" target="_blank" rel="noopener">Open in a new tab</a>
            </header>
            <div className="termsScroll" tabIndex={0} role="region" aria-label="Terms and conditions text">
              <p className="termsMeta">Hisaab Pakistan · Software service agreement · Effective {TERMS_EFFECTIVE}</p>
              {TERMS_SECTIONS.map((t) => (
                <div key={t.id}>
                  <h4>{t.title}</h4>
                  {t.body}
                </div>
              ))}
            </div>
          </section>
          <label className="termsAgree full">
            <input type="checkbox" name="terms" checked={form.terms} onChange={change} aria-invalid={!!errors.terms} required />
            <span>I have read and agree to the <a href="/terms" target="_blank" rel="noopener">Terms and conditions</a> and the <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a>.</span>
          </label>
          {err('terms')}
          {error && <p className="error full" role="alert" style={{ margin: 0 }}>{error}</p>}
          <button disabled={busy} className="btn full">{busy ? 'Creating your account…' : 'Create account'}</button>
        </form>
        <p className="muted">Already have an account? <Link href="/login">Log in</Link></p>
        <small className="fine">Signing up doesn’t submit anything to FBR or provincial tax authorities.</small>
      </section>
    </main>
  );
}
