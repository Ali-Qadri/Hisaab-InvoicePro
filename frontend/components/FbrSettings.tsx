'use client';

import { FormEvent, useEffect, useState } from 'react';
import { ErrorAlert, Field, Loading } from '@/components/ui';
import { api } from '@/lib/api';

type Status = {
  server_enabled: boolean; environment: 'off' | 'sandbox' | 'production'; token_set: boolean; active: boolean; auto_submit: boolean;
  business_activity: string | null; sector: string | null;
  options: { business_activities: string[]; sectors: string[] };
};

const ENV_LABEL = { off: 'Off', sandbox: 'Sandbox (testing with PRAL)', production: 'Production (live reporting)' };

/** Business admin settings for the FBR Digital Invoicing connection (PRAL DI API). */
export default function FbrSettings({ canEdit }: { canEdit: boolean }) {
  const [s, setS] = useState<Status | null>(null);
  const [f, setF] = useState({ environment: 'off', token: '', business_activity: '', sector: '', auto_submit: true });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  const apply = (x: Status) => {
    setS(x);
    setF({ environment: x.environment, token: '', business_activity: x.business_activity || '', sector: x.sector || '', auto_submit: x.auto_submit });
  };
  useEffect(() => { api<Status>('/integrations/fbr/status').then(apply).catch((e) => setError(e.message)); }, []);

  async function save(e: FormEvent, clearToken = false) {
    e.preventDefault();
    if (f.environment === 'production' && s?.environment !== 'production'
      && !confirm('Switch to production? Every invoice you issue from now on will be reported to FBR as a real sales tax invoice.')) return;
    setBusy(true); setError(''); setSaved('');
    try {
      const x = await api<Status>('/integrations/fbr', { method: 'PUT', body: {
        environment: f.environment, token: f.token.trim() || null, clear_token: clearToken,
        business_activity: f.business_activity || null, sector: f.sector || null, auto_submit: f.auto_submit,
      } });
      apply(x);
      setSaved(x.active ? `Saved. FBR reporting is on (${x.environment}). FBR checks the token when the first invoice is sent.` : 'Saved. FBR reporting is off.');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  if (!s) return error ? <ErrorAlert message={error} /> : <Loading rows={3} />;

  return (
    <form className="card" style={{ marginTop: 16 }} onSubmit={save} noValidate>
      <div className="fbrHead">
        <div>
          <h2 style={{ marginBottom: 4 }}>FBR Digital Invoicing</h2>
          <p className="muted" style={{ margin: 0 }}>Report each sales tax invoice to FBR in real time, as required for sales tax registered businesses.</p>
        </div>
        <span className={'badge ' + (s.active ? (s.environment === 'production' ? 'paid' : 'issued') : 'draft')}>
          {s.active ? (s.environment === 'production' ? 'Live' : 'Sandbox') : 'Off'}
        </span>
      </div>
      {!s.server_enabled && <div className="alert error" style={{ marginTop: 12 }}>FBR reporting is switched off on this server.</div>}
      <ol className="fbrSteps">
        <li>Log in to <b>IRIS</b> (iris.fbr.gov.pk), open <b>Digital Invoicing</b>, and register this software as your ERP.</li>
        <li>Generate your <b>sandbox</b> security token and paste it below. Test until PRAL clears the scenarios for your business activity.</li>
        <li>Generate the <b>production</b> token, paste it here and switch to Production.</li>
      </ol>
      <div className="form">
        <Field label="Connection">
          <select value={f.environment} disabled={!canEdit} onChange={(e) => setF({ ...f, environment: e.target.value })}>
            {(Object.keys(ENV_LABEL) as (keyof typeof ENV_LABEL)[]).map((k) => <option key={k} value={k}>{ENV_LABEL[k]}</option>)}
          </select>
        </Field>
        <Field label="PRAL security token" hint={s.token_set ? 'A token is saved (stored encrypted). Paste a new one to replace it.' : 'From IRIS → Digital Invoicing. Kept encrypted, never shown again.'}>
          <input type="password" autoComplete="off" spellCheck={false} disabled={!canEdit} value={f.token}
            placeholder={s.token_set ? '•••••••• saved' : 'Paste token'} onChange={(e) => setF({ ...f, token: e.target.value })} />
        </Field>
        <Field label="Business activity" hint="As registered in your sales tax profile">
          <select value={f.business_activity} disabled={!canEdit} onChange={(e) => setF({ ...f, business_activity: e.target.value })}>
            <option value="">Choose…</option>
            {s.options.business_activities.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Sector">
          <select value={f.sector} disabled={!canEdit} onChange={(e) => setF({ ...f, sector: e.target.value })}>
            <option value="">Choose…</option>
            {s.options.sectors.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <label className="checkRow">
          <input type="checkbox" checked={f.auto_submit} disabled={!canEdit} onChange={(e) => setF({ ...f, auto_submit: e.target.checked })} />
          Report invoices to FBR automatically when they are issued
        </label>
      </div>
      <div style={{ marginTop: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <ErrorAlert message={error} />
        {saved && <div className="alert ok" role="status" style={{ width: '100%' }}>{saved}</div>}
        {canEdit && <button className="b primary" disabled={busy}>{busy ? 'Saving…' : 'Save FBR settings'}</button>}
        {canEdit && s.token_set && <button type="button" className="b danger" disabled={busy} onClick={(e) => confirm('Remove the saved token? Invoices will stop being reported to FBR.') && save(e as unknown as FormEvent, true)}>Remove token</button>}
      </div>
    </form>
  );
}
