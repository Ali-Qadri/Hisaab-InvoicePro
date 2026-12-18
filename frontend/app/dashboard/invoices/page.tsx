'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Empty, ErrorAlert, Loading, StatusBadge } from '@/components/ui';
import { api, Paginated } from '@/lib/api';
import { date, money } from '@/lib/format';

type InvoiceRow = {
  id: string; invoice_number: string | null; status: string; grand_total: string; balance_due: string;
  issue_date: string; due_date: string | null; customer: { id: string; name: string } | null;
};

const TABS: [string, string][] = [['', 'All'], ['draft', 'Drafts'], ['unpaid', 'Unpaid'], ['overdue', 'Overdue'], ['paid', 'Paid'], ['voided', 'Void']];

export default function Invoices() {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<InvoiceRow> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setStatus(new URLSearchParams(window.location.search).get('status') || '');
  }, []);

  const load = useCallback(() => {
    if (status === null) return;
    const q = new URLSearchParams({ page: String(page) });
    if (status) q.set('status', status);
    if (search.trim()) q.set('search', search.trim());
    setData(null);
    api<Paginated<InvoiceRow>>(`/invoices?${q}`).then(setData).catch((e) => setError(e.message));
  }, [status, search, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  function pick(s: string) {
    setStatus(s);
    setPage(1);
    window.history.replaceState(null, '', s ? `?status=${s}` : window.location.pathname);
  }

  return (
    <>
      <div className="pageHead">
        <div>
          <h1>Invoices</h1>
          <p>Drafts can be edited. Issued invoices get a number and can’t be changed.</p>
        </div>
        <Link href="/dashboard/invoices/new" className="b primary">+ New invoice</Link>
      </div>

      <div className="toolbar">
        <div className="tabs" role="tablist">
          {TABS.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={status === k} className={status === k ? 'on' : ''} onClick={() => pick(k)}>{label}</button>
          ))}
        </div>
        <input type="search" placeholder="Search number or customer" aria-label="Search invoices" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <ErrorAlert message={error} />
      {!data ? <Loading rows={5} /> : data.data.length === 0 ? (
        <div className="card">
          <Empty
            title={search || status ? 'No matching invoices' : 'No invoices yet'}
            text={search || status ? 'Try another filter or search.' : 'Create your first invoice; it takes about a minute.'}
            action={!search && !status ? <Link href="/dashboard/invoices/new" className="b primary">Create invoice</Link> : undefined}
          />
        </div>
      ) : (
        <>
          <div className="tableWrap">
            <table className="t">
              <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Due</th><th>Status</th><th className="num">Amount</th><th className="num">Balance</th></tr></thead>
              <tbody>
                {data.data.map((inv) => (
                  <tr key={inv.id} className="link" onClick={() => router.push(`/dashboard/invoices/view?id=${inv.id}`)}>
                    <td><Link href={`/dashboard/invoices/view?id=${inv.id}`}>{inv.invoice_number || 'Draft'}</Link></td>
                    <td>{inv.customer?.name}</td>
                    <td className="muted">{date(inv.issue_date)}</td>
                    <td className="muted">{date(inv.due_date)}</td>
                    <td><StatusBadge status={inv.status} dueDate={inv.due_date} /></td>
                    <td className="num">{money(inv.grand_total)}</td>
                    <td className="num">{inv.status === 'voided' || inv.status === 'draft' ? '—' : money(inv.balance_due)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.last_page > 1 && (
            <div className="actions" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
              <button className="b sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ alignSelf: 'center', fontSize: 13 }}>Page {data.current_page} of {data.last_page}</span>
              <button className="b sm" disabled={page >= data.last_page} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
