'use client';

// Pieces of the Hisaab dashboard, built in HTML and CSS for the website so they stay sharp at
// any size. Every name and amount here is sample data, and the panels say so.

import { ReactNode, useMemo, useState } from 'react';

const rs = (n: number) => n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Status = 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue';
const STATUS_LABEL: Record<Status, string> = { draft: 'Draft', issued: 'Unpaid', partially_paid: 'Partly paid', paid: 'Paid', overdue: 'Overdue' };

function Badge({ status, children }: { status: string; children: ReactNode }) {
  return <span className={`pv-badge ${status}`}>{children}</span>;
}

function Tick({ ok }: { ok: boolean }) {
  return ok ? (
    <svg className="pv-mark ok" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ) : (
    <svg className="pv-mark no" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  );
}

/* ---------------------------------------------------------------------------------------------
 * 1. Invoices: the list, and one invoice followed from draft to paid
 * ------------------------------------------------------------------------------------------- */

type Step = { label: string; when: string; note?: string };
type Invoice = { id: string; no: string | null; customer: string; city: string; total: number; due: string; status: Status; steps: Step[]; paid: { how: string; when: string; amount: number }[] };

const INVOICES: Invoice[] = [
  {
    id: 'a', no: 'INV-2026-27-00025', customer: 'Example Pharmacy', city: 'Lahore', total: 141600, due: '31 Dec 2026', status: 'paid',
    steps: [{ label: 'Draft saved', when: '28 Nov' }, { label: 'Issued', when: '01 Dec' }, { label: 'Reported to FBR', when: '01 Dec', note: '1234567DI1700000000001' }],
    paid: [{ how: 'Raast', when: '05 Dec', amount: 80000 }, { how: 'Bank transfer', when: '08 Dec', amount: 61600 }],
  },
  {
    id: 'b', no: 'INV-2026-27-00024', customer: 'Example Distributors', city: 'Karachi', total: 59000, due: '27 Dec 2026', status: 'partially_paid',
    steps: [{ label: 'Draft saved', when: '26 Nov' }, { label: 'Issued', when: '27 Nov' }, { label: 'Reported to FBR', when: '27 Nov', note: '1234567DI1700000000002' }],
    paid: [{ how: 'Cheque', when: '30 Nov', amount: 20000 }],
  },
  {
    id: 'c', no: 'INV-2026-27-00023', customer: 'Example Hospital', city: 'Multan', total: 236000, due: '19 Nov 2026', status: 'overdue',
    steps: [{ label: 'Draft saved', when: '20 Oct' }, { label: 'Issued', when: '20 Oct' }, { label: 'Reported to FBR', when: '20 Oct', note: '1234567DI1700000000003' }],
    paid: [],
  },
  {
    id: 'd', no: 'INV-2026-27-00022', customer: 'Example Mart', city: 'Peshawar', total: 35400, due: '15 Dec 2026', status: 'issued',
    steps: [{ label: 'Draft saved', when: '15 Nov' }, { label: 'Issued', when: '15 Nov' }, { label: 'Reported to FBR', when: '15 Nov', note: '1234567DI1700000000004' }],
    paid: [],
  },
  {
    id: 'e', no: null, customer: 'Example Clinic', city: 'Quetta', total: 11800, due: 'Not issued', status: 'draft',
    steps: [{ label: 'Draft saved', when: '07 Dec' }],
    paid: [],
  },
  {
    id: 'f', no: 'INV-2026-27-00021', customer: 'Example Surgical', city: 'Faisalabad', total: 94400, due: '10 Dec 2026', status: 'paid',
    steps: [{ label: 'Draft saved', when: '10 Nov' }, { label: 'Issued', when: '10 Nov' }, { label: 'Reported to FBR', when: '10 Nov', note: '1234567DI1700000000005' }],
    paid: [{ how: 'JazzCash', when: '02 Dec', amount: 94400 }],
  },
];

const FILTERS: [string, (i: Invoice) => boolean][] = [
  ['All', () => true],
  ['Unpaid', (i) => i.status === 'issued' || i.status === 'partially_paid' || i.status === 'overdue'],
  ['Overdue', (i) => i.status === 'overdue'],
  ['Paid', (i) => i.status === 'paid'],
  ['Drafts', (i) => i.status === 'draft'],
];

export function InvoicesPreview() {
  const [filter, setFilter] = useState(0);
  const [picked, setPicked] = useState('a');
  const rows = useMemo(() => INVOICES.filter(FILTERS[filter][1]), [filter]);
  const inv = INVOICES.find((i) => i.id === picked) ?? INVOICES[0];
  const received = inv.paid.reduce((s, p) => s + p.amount, 0);
  const balance = inv.status === 'draft' ? inv.total : inv.total - received;

  function choose(f: number) {
    setFilter(f);
    const first = INVOICES.filter(FILTERS[f][1])[0];
    if (first) setPicked(first.id);
  }

  return (
    <div className="pv pv-invoices">
      <section className="pv-pane pv-list" aria-label="Sample invoice list">
        <header className="pv-bar">
          <h3>Invoices</h3>
          <div className="pv-tabs" role="group" aria-label="Show invoices">
            {FILTERS.map(([label], i) => (
              <button key={label} type="button" aria-pressed={filter === i} className={filter === i ? 'on' : undefined} onClick={() => choose(i)}>{label}</button>
            ))}
          </div>
        </header>
        <div className="pv-tablewrap">
          <table className="pv-table">
            <thead><tr><th scope="col">Invoice</th><th scope="col" className="pv-hide-s">Customer</th><th scope="col">Status</th><th scope="col" className="r">Amount, Rs</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={r.id === inv.id ? 'on' : undefined} onClick={() => setPicked(r.id)}>
                  <td>
                    <button type="button" className="pv-rowbtn fig" aria-pressed={r.id === inv.id} onClick={(e) => { e.stopPropagation(); setPicked(r.id); }}>
                      {r.no ? r.no.replace('INV-2026-27-', 'INV-') : 'Draft'}
                    </button>
                  </td>
                  <td className="pv-hide-s">{r.customer}<span className="pv-sub">{r.city}</span></td>
                  <td><Badge status={r.status}>{STATUS_LABEL[r.status]}</Badge></td>
                  <td className="fig r">{rs(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pv-pane pv-detail" aria-live="polite" aria-label="The chosen invoice, from draft to paid">
        <div key={inv.id} className="pv-detail-in">
        <header className="pv-detail-head">
          <p className="fig pv-sub">{inv.no ?? 'Draft, no number yet'}</p>
          <h3>{inv.customer}, {inv.city}</h3>
          <div className="pv-amount">
            <span className="fig">Rs {rs(inv.total)}</span>
            <Badge status={inv.status}>{STATUS_LABEL[inv.status]}</Badge>
          </div>
        </header>
        <ol className="pv-steps">
          {inv.steps.map((s) => (
            <li key={s.label} className="done">
              <span>{s.label}</span>
              <span className="fig pv-sub">{s.when}</span>
              {s.note && <span className="fig pv-fbrno">{s.note}</span>}
            </li>
          ))}
          {inv.paid.map((p) => (
            <li key={p.when + p.how} className="done">
              <span>Payment, {p.how}</span>
              <span className="fig pv-sub">{p.when}</span>
              <span className="fig pv-pay">Rs {rs(p.amount)}</span>
            </li>
          ))}
          {balance > 0 && (
            <li className={inv.status === 'overdue' ? 'late' : 'next'}>
              <span>{inv.status === 'draft' ? 'Ready to issue' : inv.status === 'overdue' ? `Overdue since ${inv.due}` : `Due ${inv.due}`}</span>
            </li>
          )}
        </ol>
        <dl className="pv-balance">
          <div><dt>Received</dt><dd className="fig">Rs {rs(received)}</dd></div>
          <div><dt>Balance due</dt><dd className="fig">Rs {rs(balance)}</dd></div>
        </dl>
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------
 * 2. FBR: the connection, the check before issue, and the accepted invoice
 * ------------------------------------------------------------------------------------------- */

export function FbrPreview() {
  const [env, setEnv] = useState<'sandbox' | 'production'>('sandbox');
  const [stage, setStage] = useState<'blocked' | 'ready' | 'reported'>('blocked');
  const hsOk = stage !== 'blocked';
  const checks: [string, boolean, string?][] = [
    ['Buyer NTN', true, '7654321-0'],
    ['Buyer province', true, 'Punjab'],
    ['HS code on every line', hsOk, hsOk ? undefined : 'Line 2 has no HS code'],
    ['Sales tax rate on every line', true, '18%'],
  ];

  return (
    <div className="pv pv-fbr">
      <header className="pv-bar">
        <h3>FBR Digital Invoicing</h3>
        <div className="pv-tabs" role="group" aria-label="Connection">
          <button type="button" aria-pressed={env === 'sandbox'} className={env === 'sandbox' ? 'on' : undefined} onClick={() => setEnv('sandbox')}>Sandbox</button>
          <button type="button" aria-pressed={env === 'production'} className={env === 'production' ? 'on' : undefined} onClick={() => setEnv('production')}>Production</button>
        </div>
      </header>
      <dl className="pv-kv">
        <div><dt>Connection</dt><dd>{env === 'sandbox' ? 'PRAL test system, for the scenarios' : 'Live, reported as you issue'}</dd></div>
        <div><dt>PRAL security token</dt><dd>Saved, stored encrypted</dd></div>
        <div><dt>Business activity</dt><dd>Wholesaler</dd></div>
      </dl>

      <section className="pv-check" aria-live="polite" aria-label="Check before issue">
        <div className="pv-check-head">
          <p><span className="fig">INV-2026-27-00026</span> <span className="pv-sub">Example Pharmacy, Lahore</span></p>
          {stage === 'reported' ? <Badge status="paid">Accepted</Badge> : stage === 'ready' ? <Badge status="issued">Ready to issue</Badge> : <Badge status="overdue">1 thing to fix</Badge>}
        </div>
        <ul className="pv-checks">
          {checks.map(([label, ok, note]) => (
            <li key={label} className={ok ? undefined : 'no'}>
              <Tick ok={ok} />
              <span>{label}</span>
              {note && <span className={ok ? 'fig pv-sub' : 'pv-fix'}>{note}</span>}
            </li>
          ))}
        </ul>
        {stage === 'reported' && (
          <div className="pv-accepted">
            <span className="pv-sub">FBR invoice number</span>
            <span className="fig">{env === 'sandbox' ? '1234567DI1700000000099' : '1234567DI1700000000006'}</span>
          </div>
        )}
        <div className="pv-actions">
          {stage === 'blocked' && <button type="button" className="pv-btn" onClick={() => setStage('ready')}>Add HS code 3808.9400</button>}
          {stage === 'ready' && <button type="button" className="pv-btn primary" onClick={() => setStage('reported')}>Issue and report</button>}
          {stage === 'reported' && <button type="button" className="pv-btn" onClick={() => setStage('blocked')}>Start again</button>}
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------
 * 3. Reports: the period's totals, sales by month, sales tax by rate, money owed by age
 * ------------------------------------------------------------------------------------------- */

const MONTHS: [string, number][] = [['Jul', 142000], ['Aug', 168000], ['Sep', 155000], ['Oct', 190000], ['Nov', 176000], ['Dec', 224000]];
const BY_RATE: [string, number, number][] = [['18%', 1020000, 183600], ['Exempt', 35000, 0]];
const AGEING: [string, number][] = [['Not yet due', 74400], ['1 to 30 days', 236000], ['31 to 60 days', 0], ['Over 60 days', 0]];

export function ReportsPreview() {
  const net = BY_RATE.reduce((s, r) => s + r[1], 0);
  const tax = BY_RATE.reduce((s, r) => s + r[2], 0);
  const max = Math.max(...MONTHS.map((m) => m[1]));
  return (
    <div className="pv pv-reports">
      <header className="pv-bar">
        <h3>Reports</h3>
        <span className="pv-sub fig">01 Jul to 31 Dec 2026</span>
      </header>
      <dl className="pv-stats">
        <div><dt>Sales excl. tax</dt><dd className="fig">{rs(net)}</dd></div>
        <div><dt>Sales tax charged</dt><dd className="fig">{rs(tax)}</dd></div>
        <div><dt>Sales incl. tax</dt><dd className="fig">{rs(net + tax)}</dd></div>
      </dl>
      <div className="pv-report-grid">
        <section aria-label="Sales by month, excluding tax">
          <h4>Sales by month</h4>
          <ul className="pv-bars">
            {MONTHS.map(([m, v]) => (
              <li key={m}>
                <span className="fig">{Math.round(v / 1000)}k</span>
                <i style={{ blockSize: `${(v / max) * 100}%` }} />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h4>Sales tax by rate</h4>
          <table className="pv-table pv-table-tight">
            <thead><tr><th scope="col">Rate</th><th scope="col" className="r">Taxable</th><th scope="col" className="r">Tax</th></tr></thead>
            <tbody>
              {BY_RATE.map(([r, v, t]) => <tr key={r}><td>{r}</td><td className="fig r">{rs(v)}</td><td className="fig r">{rs(t)}</td></tr>)}
            </tbody>
          </table>
          <h4>Money owed, by age</h4>
          <table className="pv-table pv-table-tight">
            <tbody>
              {AGEING.map(([l, v], i) => <tr key={l}><td>{l}</td><td className={'fig r' + (i > 0 && v > 0 ? ' late' : '')}>{rs(v)}</td></tr>)}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------
 * 4. Products: HS codes, units, prices and tax rates, kept on file
 * ------------------------------------------------------------------------------------------- */

const PRODUCTS: [string, string, string, number, string][] = [
  ['Nitrile gloves, box of 100', '4015.1900', 'Box', 1500, '18%'],
  ['Hand sanitiser, 500 ml', '3808.9400', 'Bottle', 650, '18%'],
  ['Portland cement, 50 kg', '2523.2900', 'Bag', 1450, '18%'],
  ['Deformed steel bar, 12 mm', '7214.2000', 'Kg', 265, '18%'],
  ['LED bulb, 12 W', '8539.5200', 'Piece', 380, '18%'],
  ['Cotton yarn, 20s', '5205.1200', 'Kg', 890, '18%'],
];

export function ProductsPreview() {
  const [q, setQ] = useState('');
  const rows = PRODUCTS.filter((p) => (p[0] + ' ' + p[1]).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="pv pv-products">
      <header className="pv-bar">
        <h3>Products and services</h3>
        <label className="pv-search">
          <span className="pv-sr">Search the sample products</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or HS code" />
        </label>
      </header>
      <div className="pv-tablewrap">
        <table className="pv-table">
          <thead><tr><th scope="col">Item</th><th scope="col">HS code</th><th scope="col" className="pv-hide-n">Unit</th><th scope="col" className="r">Price, Rs</th><th scope="col" className="r">Tax</th></tr></thead>
          <tbody>
            {rows.map(([name, hs, unit, price, tax]) => (
              <tr key={hs}><td>{name}<span className="pv-sub">Goods at standard rate</span></td><td className="fig">{hs}</td><td className="pv-hide-n">{unit}</td><td className="fig r">{rs(price)}</td><td className="fig r">{tax}</td></tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="pv-empty">No sample product matches “{q}”.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
