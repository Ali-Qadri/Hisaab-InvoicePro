'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '@/components/AppShell';
import { ErrorAlert, Loading } from '@/components/ui';
import { AccountStatus, AccountStatusBadge, ActionDialog, ActionResult, AdminAction, ago, eventText, resultText } from '@/components/admin';
import { api } from '@/lib/api';
import { date, money } from '@/lib/format';

type Detail = {
  account: {
    id: string; legal_name: string; display_name: string | null; ntn: string | null; strn: string | null; email: string | null; phone: string | null;
    status: AccountStatus; status_reason: string | null; status_changed_at: string | null; province: string | null; city: string | null;
    address: string | null; business_type: string | null; industry: string | null; website: string | null; created_at: string;
    fbr_environment: string | null; fbr_connected: boolean;
  };
  users: { id: string; name: string; email: string; phone: string | null; city: string | null; address: string | null; role: string; avatar: string | null; email_verified: boolean; two_factor_enabled: boolean; is_active: boolean; created_at: string; last_active_at: string | null }[];
  stats: { customers: number; products: number; invoices_issued: number; invoices_draft: number; invoiced_total: number; last_invoice_at: string | null; fbr_submitted: number };
  activity: { event: string; at: string; ip: string | null; metadata: Record<string, unknown> | null }[];
};

const ROLE: Record<string, string> = { business_admin: 'Owner', accountant: 'Accountant', staff: 'Staff' };

export default function AdminAccount() {
  const router = useRouter();
  const [id, setId] = useState('');
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<AdminAction | null>(null);

  useEffect(() => setId(new URLSearchParams(window.location.search).get('id') || ''), []);

  const load = useCallback(() => {
    if (!id) return;
    api<Detail>(`/super-admin/tenants/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function quick(action: 'approve' | 'reactivate') {
    setBusy(true); setError(''); setNotice('');
    try {
      setNotice(resultText(await api<ActionResult>(`/super-admin/tenants/${id}/${action}`, { method: 'POST' })));
      load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  function done(r: ActionResult) {
    setDialog(null);
    if (dialog === 'delete') {
      sessionStorage.setItem('admin_notice', resultText(r));
      router.replace('/super-admin/accounts/');
      return;
    }
    setNotice(resultText(r));
    load();
  }

  if (!data) return <><Link className="crumb" href="/super-admin/accounts/">← Accounts</Link><ErrorAlert message={error || (id ? '' : 'No account selected.')} />{!error && id && <Loading rows={8} />}</>;
  const { account: a, stats, users } = data;

  return (
    <>
      <Link className="crumb" href="/super-admin/accounts/">← Accounts</Link>
      <div className="pageHead">
        <div>
          <h1>{a.display_name || a.legal_name} <AccountStatusBadge status={a.status} /></h1>
          <p>Joined {date(a.created_at)}{a.status_changed_at ? ` · status changed ${ago(a.status_changed_at)}` : ''}</p>
        </div>
        <div className="actions">
          {a.status === 'pending' && <button className="b primary" disabled={busy} onClick={() => quick('approve')}>{busy ? 'Approving…' : 'Approve account'}</button>}
          {a.status === 'suspended' && <button className="b primary" disabled={busy} onClick={() => quick('reactivate')}>{busy ? 'Reactivating…' : 'Reactivate'}</button>}
          <button className="b" onClick={() => setDialog('email')}>Send email</button>
          {a.status !== 'suspended' && <button className="b danger" onClick={() => setDialog('suspend')}>{a.status === 'pending' ? 'Decline' : 'Suspend'}</button>}
          <button className="b danger" onClick={() => setDialog('delete')}>Delete</button>
        </div>
      </div>
      <ErrorAlert message={error} />
      {notice && <div className="alert ok" role="status">{notice}</div>}
      {a.status === 'pending' && <div className="alert info">This business can sign in but can’t use any features until you approve it. Approving emails the owner.</div>}
      {a.status === 'suspended' && a.status_reason && <div className="alert error"><b>Reason given to the owner:</b> {a.status_reason}</div>}

      <div className="grid kpis">
        <div className="card kpi"><small>Invoices issued</small><strong>{stats.invoices_issued}</strong><span>{stats.invoices_draft} drafts · last {stats.last_invoice_at ? ago(stats.last_invoice_at) : 'never'}</span></div>
        <div className="card kpi"><small>Total invoiced</small><strong>{money(stats.invoiced_total, false)}</strong><span>Excludes drafts and voided</span></div>
        <div className="card kpi"><small>Reported to FBR</small><strong>{stats.fbr_submitted}</strong><span>{a.fbr_connected ? `Connected (${a.fbr_environment || 'sandbox'})` : 'Not connected'}</span></div>
        <div className="card kpi"><small>Customers · products</small><strong>{stats.customers} · {stats.products}</strong><span>Saved in this account</span></div>
      </div>

      <div className="grid two dashGrid">
        <section className="card">
          <div className="cardHead"><h2>Business details</h2></div>
          <dl className="kv">
            <dt>Legal name</dt><dd>{a.legal_name}</dd>
            <dt>NTN</dt><dd>{a.ntn || '—'}</dd>
            <dt>STRN</dt><dd>{a.strn || '—'}</dd>
            <dt>Email</dt><dd>{a.email ? <a href={`mailto:${a.email}`}>{a.email}</a> : '—'}</dd>
            <dt>Phone</dt><dd>{a.phone ? <a href={`tel:${a.phone.replace(/\s/g, '')}`}>{a.phone}</a> : '—'}</dd>
            <dt>Address</dt><dd>{[a.address, a.city, a.province].filter(Boolean).join(', ') || '—'}</dd>
            <dt>Business type</dt><dd>{[a.business_type, a.industry].filter(Boolean).join(' · ') || '—'}</dd>
            <dt>Website</dt><dd>{a.website || '—'}</dd>
          </dl>
        </section>
        <section className="card">
          <div className="cardHead"><h2>Activity</h2><span>Latest 25</span></div>
          {data.activity.length ? (
            <ul className="activity">
              {data.activity.map((e, i) => (
                <li key={i}><b>{eventText(e.event)}</b><span>{e.metadata && typeof e.metadata.reason === 'string' ? e.metadata.reason : e.metadata && typeof e.metadata.subject === 'string' ? `“${e.metadata.subject}”` : e.ip ? `IP ${e.ip}` : ''}</span><time dateTime={e.at}>{ago(e.at)}</time></li>
              ))}
            </ul>
          ) : <p className="muted">No activity yet.</p>}
        </section>
      </div>

      <section className="card">
        <div className="cardHead"><h2>People</h2><span>{users.length} {users.length === 1 ? 'user' : 'users'}</span></div>
        <div className="tableWrap flat">
          <table className="t">
            <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Phone &amp; address</th><th>Security</th><th>Last active</th><th>Joined</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><span className="person"><Avatar user={u} size={28} /><b>{u.name}</b></span></td>
                  <td>{ROLE[u.role] || u.role}{!u.is_active && <> <span className="badge inactive">Deactivated</span></>}</td>
                  <td><a href={`mailto:${u.email}`}>{u.email}</a><small className="sub">{u.email_verified ? 'Verified' : 'Not verified'}</small></td>
                  <td>{u.phone ? <a href={`tel:${u.phone.replace(/\s/g, '')}`}>{u.phone}</a> : '—'}<small className="sub">{[u.address, u.city].filter(Boolean).join(', ') || 'No address yet'}</small></td>
                  <td className="muted">{u.two_factor_enabled ? 'Two-factor on' : 'Password only'}</td>
                  <td className="muted">{ago(u.last_active_at)}</td>
                  <td className="muted">{date(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {dialog && <ActionDialog action={dialog} account={a} onClose={() => setDialog(null)} onDone={done} />}
    </>
  );
}
