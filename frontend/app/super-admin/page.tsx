'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ErrorAlert, Loading } from '@/components/ui';
import { AccountRow, ActionResult, ago, eventText, resultText } from '@/components/admin';
import { api } from '@/lib/api';
import { date, money } from '@/lib/format';

type Overview = {
  accounts: { total: number; pending: number; active: number; suspended: number; new_7_days: number; new_30_days: number };
  users: { total: number; active_7_days: number; unverified: number };
  invoices: { issued: number; issued_this_month: number; value_this_month: number; fbr_submitted: number };
  signups: { date: string; count: number }[];
  pending: AccountRow[];
  activity: { event: string; at: string; business: string | null }[];
};

const n = new Intl.NumberFormat('en-PK');

export default function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    api<Overview>('/super-admin/overview').then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function approve(a: AccountRow) {
    setBusy(a.id); setError(''); setNotice('');
    try {
      setNotice(resultText(await api<ActionResult>(`/super-admin/tenants/${a.id}/approve`, { method: 'POST' })));
      load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  }

  if (!data) return <><Head /><ErrorAlert message={error} />{!error && <Loading rows={6} />}</>;
  const { accounts, users, invoices } = data;

  return (
    <>
      <Head />
      <ErrorAlert message={error} />
      {notice && <div className="alert ok" role="status">{notice}</div>}

      <div className="grid kpis">
        <Link href="/super-admin/accounts/?status=pending" className={'card kpi kpiLink' + (accounts.pending ? ' attention' : '')}>
          <small>Awaiting approval</small><strong>{n.format(accounts.pending)}</strong>
          <span>{accounts.pending ? 'Review now →' : 'Nothing to review'}</span>
        </Link>
        <Link href="/super-admin/accounts/" className="card kpi kpiLink">
          <small>Businesses</small><strong>{n.format(accounts.total)}</strong>
          <span>{n.format(accounts.active)} active · {n.format(accounts.suspended)} suspended</span>
        </Link>
        <div className="card kpi">
          <small>Users</small><strong>{n.format(users.total)}</strong>
          <span>{n.format(users.active_7_days)} active this week · {n.format(users.unverified)} unverified</span>
        </div>
        <div className="card kpi">
          <small>Invoiced this month</small><strong>{money(invoices.value_this_month, false)}</strong>
          <span>{n.format(invoices.issued_this_month)} invoices · {n.format(invoices.fbr_submitted)} reported to FBR in total</span>
        </div>
      </div>

      <div className="grid two dashGrid">
        <section className="card">
          <div className="cardHead"><h2>New signups, last 30 days</h2><span>{n.format(accounts.new_30_days)} in total · {n.format(accounts.new_7_days)} this week</span></div>
          <SignupChart days={data.signups} />
        </section>
        <section className="card">
          <div className="cardHead"><h2>Recent activity</h2></div>
          {data.activity.length ? (
            <ul className="activity">
              {data.activity.map((a, i) => (
                <li key={i}><b>{a.business || 'Deleted account'}</b><span>{eventText(a.event)}</span><time dateTime={a.at}>{ago(a.at)}</time></li>
              ))}
            </ul>
          ) : <p className="muted">No signups or admin actions yet.</p>}
        </section>
      </div>

      <section className="card">
        <div className="cardHead"><h2>Waiting for approval</h2>{accounts.pending > data.pending.length && <Link href="/super-admin/accounts/?status=pending">See all {accounts.pending}</Link>}</div>
        {data.pending.length ? (
          <div className="tableWrap flat">
            <table className="t">
              <thead><tr><th>Business</th><th>Owner</th><th>Signed up</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.pending.map((a) => (
                  <tr key={a.id}>
                    <td><Link className="rowLink" href={`/super-admin/accounts/view/?id=${a.id}`}>{a.legal_name}</Link><small className="sub">{[a.province, a.phone].filter(Boolean).join(' · ') || '—'}</small></td>
                    <td>{a.owner?.name || '—'}<small className="sub">{a.owner?.email}{a.owner && !a.owner.email_verified && ' · email not verified'}</small></td>
                    <td className="muted">{date(a.created_at)}</td>
                    <td className="rowActions">
                      <Link className="b sm ghost" href={`/super-admin/accounts/view/?id=${a.id}`}>Review</Link>
                      <button className="b sm primary" disabled={busy === a.id} onClick={() => approve(a)}>{busy === a.id ? 'Approving…' : 'Approve'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted" style={{ margin: 0 }}>No accounts are waiting. New signups appear here, and you’ll get an email for each one.</p>}
      </section>
    </>
  );
}

function Head() {
  return <div className="pageHead"><div><h1>Overview</h1><p>Signups, usage and accounts waiting for your review.</p></div></div>;
}

/** One thin bar per day; hover or focus a bar for its exact count. A table carries the same numbers for screen readers. */
function SignupChart({ days }: { days: { date: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const label = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <>
      <div className="signupChart" aria-hidden="true">
        <div className="scPlot">
          {days.map((d) => (
            <div key={d.date} className="scDay">
              <i style={{ height: d.count ? `${Math.max(4, (d.count / max) * 100)}%` : 0 }} />
              <span className="scTip"><b>{d.count}</b> signup{d.count === 1 ? '' : 's'}<br />{label(d.date)}</span>
            </div>
          ))}
        </div>
        <div className="scAxis"><span>{label(days[0].date)}</span><span>{label(days[Math.floor(days.length / 2)].date)}</span><span>Today</span></div>
      </div>
      <table className="sr-only">
        <caption>New signups per day, last 30 days</caption>
        <thead><tr><th>Day</th><th>Signups</th></tr></thead>
        <tbody>{days.map((d) => <tr key={d.date}><td>{label(d.date)}</td><td>{d.count}</td></tr>)}</tbody>
      </table>
    </>
  );
}
