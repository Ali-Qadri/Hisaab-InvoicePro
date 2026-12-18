'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Empty, ErrorAlert, Loading } from '@/components/ui';
import { AccountRow, AccountStatusBadge, ago } from '@/components/admin';
import { api, Paginated } from '@/lib/api';
import { date } from '@/lib/format';

const FILTERS: [string, string][] = [['', 'All'], ['pending', 'Awaiting approval'], ['active', 'Active'], ['suspended', 'Suspended']];

export default function AdminAccounts() {
  const [status, setStatus] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Paginated<AccountRow> | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const n = sessionStorage.getItem('admin_notice');
    if (n) { setNotice(n); sessionStorage.removeItem('admin_notice'); }
  }, []);

  // The status filter comes from the address (?status=pending), so links from the overview land filtered.
  useEffect(() => setStatus(new URLSearchParams(window.location.search).get('status') || ''), []);

  const load = useCallback(() => {
    if (status === null) return;
    const q = new URLSearchParams({ page: String(page) });
    if (status) q.set('status', status);
    if (search.trim()) q.set('search', search.trim());
    api<Paginated<AccountRow>>(`/super-admin/tenants?${q}`).then((r) => { setRows(r); setError(''); }).catch((e) => setError(e.message));
  }, [status, search, page]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  function pick(s: string) {
    setStatus(s); setPage(1);
    window.history.replaceState(null, '', s ? `?status=${s}` : window.location.pathname);
  }

  return (
    <>
      <div className="pageHead"><div><h1>Accounts</h1><p>Every business on Hisaab. Open one to see its details, approve, suspend, email or delete it.</p></div></div>
      <ErrorAlert message={error} />
      {notice && <div className="alert ok" role="status">{notice}</div>}
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Filter by status">
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" className={status === value ? 'on' : ''} aria-pressed={status === value} onClick={() => pick(value)}>{label}</button>
          ))}
        </div>
        <input type="search" placeholder="Search business, owner, email, NTN or phone" aria-label="Search accounts" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>
      {!rows ? <Loading rows={6} /> : rows.data.length === 0 ? (
        <div className="card"><Empty title="No accounts found" text={search ? 'Try a different search.' : 'No accounts match this filter.'} /></div>
      ) : <>
        <div className="tableWrap">
          <table className="t">
            <thead><tr><th>Business</th><th>Owner</th><th className="num">Users</th><th className="num">Invoices</th><th>Last active</th><th>Joined</th><th>Status</th></tr></thead>
            <tbody>
              {rows.data.map((a) => (
                <tr key={a.id}>
                  <td><Link className="rowLink" href={`/super-admin/accounts/view/?id=${a.id}`}>{a.display_name || a.legal_name}</Link><small className="sub">{[a.city, a.province].filter(Boolean).join(', ') || '—'}{a.ntn ? ` · NTN ${a.ntn}` : ''}</small></td>
                  <td>{a.owner?.name || '—'}<small className="sub">{a.owner?.email || a.email}</small></td>
                  <td className="num">{a.users_count}</td>
                  <td className="num">{a.invoices_issued}</td>
                  <td className="muted">{ago(a.last_active_at)}</td>
                  <td className="muted">{date(a.created_at)}</td>
                  <td><AccountStatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.last_page > 1 && (
          <div className="pager">
            <button className="b sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {rows.current_page} of {rows.last_page} · {rows.total} accounts</span>
            <button className="b sm" disabled={page >= rows.last_page} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </>}
    </>
  );
}
