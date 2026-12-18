'use client';

import { useEffect, useState } from 'react';
import { ErrorAlert, Field, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { date, money, today } from '@/lib/format';

type Overview = { from: string; to: string; summary: { invoice_count: number; net_sales: number; tax_total: number; gross_sales: number; collected: number } };
type Sales = { data: { bucket: string; invoice_count: number; net_sales: number; tax_total: number; gross_sales: number }[] };
type Tax = { data: { tax_rate: number; line_count: number; taxable_value: number; tax_amount: number }[] };
type Receivables = { as_of: string; buckets: Record<string, number>; total: number };

const PERIODS: [string, string][] = [['daily', 'Today'], ['weekly', 'This week'], ['monthly', 'This month'], ['quarterly', 'This quarter'], ['yearly', 'This year'], ['custom', 'Custom dates']];
const AGEING: [string, string][] = [['current', 'Not yet due'], ['1_30', '1–30 days late'], ['31_60', '31–60 days late'], ['61_90', '61–90 days late'], ['90_plus', 'Over 90 days late']];

export default function Reports() {
  const [period, setPeriod] = useState('monthly');
  const [from, setFrom] = useState(today(-30));
  const [to, setTo] = useState(today());
  const [data, setData] = useState<{ o: Overview; s: Sales; t: Tax } | null>(null);
  const [ar, setAr] = useState<Receivables | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Receivables>('/reports/receivables').then(setAr).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (period === 'custom' && (!from || !to || to < from)) return;
    const q = new URLSearchParams({ period });
    if (period === 'custom') { q.set('from', from); q.set('to', to); }
    setData(null); setError('');
    Promise.all([api<Overview>(`/reports/overview?${q}`), api<Sales>(`/reports/sales?${q}`), api<Tax>(`/reports/tax?${q}`)])
      .then(([o, s, t]) => setData({ o, s, t }))
      .catch((e) => setError(e.message));
  }, [period, from, to]);

  return (
    <>
      <div className="pageHead">
        <div>
          <h1>Reports</h1>
          <p>Only issued invoices count. Drafts and void invoices are left out.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form" style={{ gridTemplateColumns: period === 'custom' ? 'repeat(3, minmax(0,1fr))' : 'minmax(0, 320px)' }}>
          <Field label="Period">
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          {period === 'custom' && <>
            <Field label="From"><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To"><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
          </>}
        </div>
      </div>

      <ErrorAlert message={error} />
      {!data ? <Loading rows={6} /> : <>
        <p className="muted" style={{ color: 'var(--muted)', margin: '0 0 10px' }}>{date(data.o.from)} to {date(data.o.to)}</p>
        <div className="grid kpis">
          <div className="card kpi"><small>Sales incl. tax</small><strong>{money(data.o.summary.gross_sales, false)}</strong><span>{data.o.summary.invoice_count} invoices</span></div>
          <div className="card kpi"><small>Sales excl. tax</small><strong>{money(data.o.summary.net_sales, false)}</strong><span>Taxable value</span></div>
          <div className="card kpi"><small>Sales tax charged</small><strong>{money(data.o.summary.tax_total, false)}</strong><span>Output tax</span></div>
          <div className="card kpi"><small>Collected</small><strong>{money(data.o.summary.collected, false)}</strong><span>Against these invoices</span></div>
        </div>

        <div className="grid two" style={{ marginBottom: 16 }}>
          <div className="card">
            <h2>Sales breakdown</h2>
            {data.s.data.length === 0 ? <p className="muted" style={{ color: 'var(--muted)' }}>No issued invoices in this period.</p> : (
              <table className="t">
                <thead><tr><th>Period</th><th className="num">Invoices</th><th className="num">Excl. tax</th><th className="num">Tax</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {data.s.data.map((r) => (
                    <tr key={r.bucket}><td>{r.bucket.length === 7 ? new Date(r.bucket + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : date(r.bucket)}</td>
                      <td className="num">{r.invoice_count}</td><td className="num">{money(r.net_sales)}</td><td className="num">{money(r.tax_total)}</td><td className="num">{money(r.gross_sales)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="card">
            <h2>Sales tax by rate</h2>
            {data.t.data.length === 0 ? <p className="muted" style={{ color: 'var(--muted)' }}>No taxable sales in this period.</p> : (
              <table className="t">
                <thead><tr><th>Rate</th><th className="num">Lines</th><th className="num">Taxable value</th><th className="num">Tax</th></tr></thead>
                <tbody>
                  {data.t.data.map((r) => (
                    <tr key={r.tax_rate}><td>{r.tax_rate}%</td><td className="num">{r.line_count}</td><td className="num">{money(r.taxable_value)}</td><td className="num">{money(r.tax_amount)}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="muted" style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 0 }}>A summary to help prepare your sales tax return. Check it with your tax advisor before filing.</p>
          </div>
        </div>
      </>}

      {ar && (
        <div className="card">
          <h2>Money owed to you (as of {date(ar.as_of)})</h2>
          <table className="t">
            <tbody>
              {AGEING.map(([k, l]) => (
                <tr key={k}><td>{l}</td><td className="num" style={{ color: k !== 'current' && ar.buckets[k] > 0 ? 'var(--danger)' : undefined }}>{money(ar.buckets[k])}</td></tr>
              ))}
              <tr><td><b>Total outstanding</b></td><td className="num"><b>{money(ar.total)}</b></td></tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
