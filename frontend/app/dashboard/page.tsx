'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from '@/components/AppShell';
import { Empty, ErrorAlert, Loading, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { date, money } from '@/lib/format';

type Summary = {
  kpis: { sales_this_month: number; tax_this_month: number; invoices_this_month: number; outstanding: number; overdue_count: number; draft_count: number };
  trend: { month: string; total: number }[];
  recent_invoices: { id: string; invoice_number: string | null; status: string; grand_total: string; issue_date: string; due_date: string | null; customer: { name: string } | null }[];
  setup: { business_profile: boolean; customer: boolean; product: boolean; invoice: boolean };
};

const STEPS: [keyof Summary['setup'], string, string][] = [
  ['business_profile', 'Add your NTN and business address', '/dashboard/business'],
  ['customer', 'Add your first customer', '/dashboard/customers'],
  ['product', 'Add a product or service', '/dashboard/products'],
  ['invoice', 'Create and issue your first invoice', '/dashboard/invoices/new'],
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

// A small line of the six months behind the sales figure, scaled to its own range.
function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${30 - (v / max) * 28}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <polyline points={`0,32 ${pts} 100,32`} fill="currentColor" opacity="0.1" stroke="none" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

// One hue per figure, so the four tiles read apart at a glance: sales green, waiting blue, overdue red, tax violet.
const KPI_PATH: Record<'sales' | 'due' | 'late' | 'tax', string> = {
  sales: 'M3 17l5.5-5.5 4 4L21 7M15 7h6v6',
  due: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  late: 'M12 3 2.5 20h19zM12 10v4.5M12 17.5v.01',
  tax: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 14.5l5-5M9.75 9.75h.01M14.25 14.25h.01',
};
function KpiIcon({ tone }: { tone: keyof typeof KPI_PATH }) {
  return (
    <span className={'kpiIcon ' + tone} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d={KPI_PATH[tone]} /></svg>
    </span>
  );
}

export default function Home() {
  const { user } = useSession();
  const router = useRouter();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [fbr, setFbr] = useState<{ active: boolean; environment: string } | null>(null);

  useEffect(() => {
    api<Summary>('/dashboard').then(setData).catch((e) => setError(e.message));
    api<{ active: boolean; environment: string }>('/integrations/fbr/status').then(setFbr).catch(() => {});
  }, []);

  if (error) return <ErrorAlert message={error} />;
  if (!data) return <Loading rows={6} />;

  const { kpis, setup } = data;
  const done = STEPS.filter(([k]) => setup[k]).length;
  const max = Math.max(...data.trend.map((t) => t.total), 1);
  const [prev, cur] = data.trend.slice(-2);
  const change = prev && cur && prev.total > 0 ? Math.round(((cur.total - prev.total) / prev.total) * 100) : null;
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <div className="pageHead">
        <div>
          <p className="today">{today}</p>
          <h1>{greeting()}, {user.name.split(' ')[0]}</h1>
          <p>Here’s how {user.tenant?.name} is doing this month.</p>
        </div>
        <div className="actions">
          <Link href="/dashboard/customers" className="b">Customers</Link>
          <Link href="/dashboard/invoices/new" className="b primary">New invoice</Link>
        </div>
      </div>

      <div className="grid kpis">
        <div className="card kpi">
          <div className="kpiTop">
            <small>Sales this month</small>
            <KpiIcon tone="sales" />
          </div>
          <strong>{money(kpis.sales_this_month, false)}</strong>
          <span className="kpiFoot">
            {change !== null && <b className={'delta ' + (change >= 0 ? 'up' : 'down')}>{change >= 0 ? '+' : ''}{change}% on {prev.month.split(' ')[0]}</b>}
            {kpis.invoices_this_month} invoice{kpis.invoices_this_month === 1 ? '' : 's'} issued
          </span>
          <Spark values={data.trend.map((t) => t.total)} />
        </div>
        <div className="card kpi">
          <div className="kpiTop">
            <small>Waiting to be paid</small>
            <KpiIcon tone="due" />
          </div>
          <strong>{money(kpis.outstanding, false)}</strong>
          <span className="kpiFoot"><Link href="/dashboard/invoices?status=unpaid">View unpaid invoices</Link></span>
        </div>
        <div className="card kpi">
          <div className="kpiTop">
            <small>Overdue</small>
            <KpiIcon tone="late" />
          </div>
          <strong className={kpis.overdue_count ? 'late' : undefined}>{kpis.overdue_count}</strong>
          <span className="kpiFoot">{kpis.overdue_count ? <Link href="/dashboard/invoices?status=overdue">Follow up now</Link> : 'Nothing overdue'}</span>
        </div>
        <div className="card kpi">
          <div className="kpiTop">
            <small>Sales tax this month</small>
            <KpiIcon tone="tax" />
          </div>
          <strong>{money(kpis.tax_this_month, false)}</strong>
          <span className="kpiFoot">{kpis.draft_count} draft{kpis.draft_count === 1 ? '' : 's'} not yet issued</span>
        </div>
      </div>

      <div className="grid two dashGrid">
        <div className="card chart">
          <div className="cardHead">
            <h2>Sales, last 6 months</h2>
            <span>Rs, thousands</span>
          </div>
          <div className="bars" role="img" aria-label="Monthly sales for the last six months">
            {data.trend.map((t) => (
              <div key={t.month}>
                {t.total > 0 && <b>{money(t.total / 1000, false).replace('Rs ', '')}k</b>}
                <i style={{ height: `${(t.total / max) * 120}px` }} />
                <small>{t.month.split(' ')[0]}</small>
              </div>
            ))}
          </div>
        </div>
        {done < STEPS.length ? (
          <div className="card">
            <div className="cardHead">
              <h2>Get set up</h2>
              <span className="fig">{done} of {STEPS.length} done</span>
            </div>
            <div className="progress"><i style={{ width: `${(done / STEPS.length) * 100}%` }} /></div>
            <ul className="check">
              {STEPS.map(([key, label, href]) => (
                <li key={key} className={setup[key] ? 'done' : ''}>
                  <span className="dot">{setup[key] ? '✓' : ''}</span>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="card fbrState">
            <div className="cardHead">
              <h2>FBR Digital Invoicing</h2>
              <span className={'badge ' + (fbr?.active ? (fbr.environment === 'production' ? 'paid' : 'issued') : 'draft')}>
                {fbr?.active ? (fbr.environment === 'production' ? 'Production' : 'Sandbox') : 'Not set up'}
              </span>
            </div>
            <p>
              {fbr?.active
                ? fbr.environment === 'production'
                  ? 'Live: invoices are reported to FBR when you issue them.'
                  : 'Sandbox: invoices go to PRAL’s test system. Switch to production once PRAL clears your scenarios.'
                : 'Not set up. Sales tax registered businesses must report each invoice to FBR in real time.'}
            </p>
            <div><Link className="b sm" href="/dashboard/business">{fbr?.active ? 'FBR settings' : 'Set up FBR'}</Link></div>
          </div>
        )}
      </div>

      <div className="sectionHead">
        <h2>Recent invoices</h2>
        <Link href="/dashboard/invoices" className="b sm">View all</Link>
      </div>
      {data.recent_invoices.length === 0 ? (
        <div className="card">
          <Empty title="No invoices yet" text="Create your first invoice; it takes about a minute." action={<Link href="/dashboard/invoices/new" className="b primary">Create invoice</Link>} />
        </div>
      ) : (
        <div className="tableWrap">
          <table className="t">
            <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {data.recent_invoices.map((inv) => (
                <tr key={inv.id} className="link" onClick={() => router.push(`/dashboard/invoices/view?id=${inv.id}`)}>
                  <td><Link className="fig" href={`/dashboard/invoices/view?id=${inv.id}`}>{inv.invoice_number || 'Draft'}</Link></td>
                  <td>{inv.customer?.name}</td>
                  <td className="muted fig">{date(inv.issue_date)}</td>
                  <td><StatusBadge status={inv.status} dueDate={inv.due_date} /></td>
                  <td className="num">{money(inv.grand_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
