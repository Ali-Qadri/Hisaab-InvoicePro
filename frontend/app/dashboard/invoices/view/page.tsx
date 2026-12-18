'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { FBR_STATUS, FbrErrors, FbrResult, FbrStamp } from '@/components/Fbr';
import { ErrorAlert, Field, Loading, Modal, StatusBadge } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { date, money, PAYMENT_METHODS, today } from '@/lib/format';

type Item = { id: string; description: string; quantity: string; uom: string | null; hs_code: string | null; unit_price: string; tax_rate: string; line_subtotal: string; tax_amount: string; line_total: string };
type Payment = { id: string; receipt_number: string; payment_date: string; amount: string; method: string; reference: string | null };
type Party = { name?: string; legal_name?: string; display_name?: string | null; ntn: string | null; strn: string | null; address: string | null; city: string | null; phone: string | null; email: string | null; province?: string | null };
type Invoice = {
  id: string; invoice_number: string | null; status: string; issue_date: string; due_date: string | null; notes: string | null;
  subtotal: string; tax_total: string; grand_total: string; amount_paid: string; balance_due: string;
  customer: Party & { name: string }; items: Item[]; payments: Payment[];
  fbr_status: string; fbr_invoice_number: string | null; fbr_environment: string | null; fbr_submitted_at: string | null;
  fbr?: { active: boolean; environment: string; problems: string[] };
  fbr_result?: FbrResult | null;
};

const methodLabel = (m: string) => PAYMENT_METHODS.find(([k]) => k === m)?.[1] || m;
const errText = (e: unknown) => (e instanceof ApiError && Object.keys(e.fields).length ? Object.values(e.fields).flat().join(' ') : (e as Error).message);

export default function InvoiceViewPage() {
  return <Suspense fallback={<Loading rows={6} />}><InvoiceView /></Suspense>;
}

function InvoiceView() {
  const id = useSearchParams().get('id') || '';
  const router = useRouter();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [biz, setBiz] = useState<Party | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState<'' | 'pay' | 'void'>('');
  const [busy, setBusy] = useState(false);
  const [fbrResult, setFbrResult] = useState<FbrResult | null>(null);

  const load = useCallback(() => {
    Promise.all([api<Invoice>(`/invoices/${id}`), api<Party>('/business')])
      .then(([i, b]) => { setInv(i); setBiz(b); })
      .catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => {
    const issueError = sessionStorage.getItem('hisaab_issue_error');
    sessionStorage.removeItem('hisaab_issue_error');
    if (issueError) setError(`Saved as a draft but not issued. ${issueError}`);
  }, []);

  async function fbrCall(kind: 'validate' | 'submit') {
    setBusy(true); setError(''); setNotice(''); setFbrResult(null);
    try {
      if (kind === 'validate') {
        const r = await api<FbrResult>(`/invoices/${id}/fbr-validate`, { method: 'POST' });
        setFbrResult(r);
        if (r.outcome === 'valid') setNotice('FBR checked this invoice and found no problems. It has not been reported yet.');
      } else {
        const r = await api<{ result: FbrResult; invoice: Invoice }>(`/invoices/${id}/fbr-submit`, { method: 'POST' });
        setFbrResult(r.result); load();
        setNotice(`Reported to FBR. FBR invoice no. ${r.result.fbr_invoice_number}`);
      }
    } catch (e) {
      const body = e instanceof ApiError ? (e.body as { result?: FbrResult } | null) : null;
      if (body?.result) {
        setFbrResult(body.result);
        load();
      } else setError(errText(e));
    } finally { setBusy(false); }
  }

  async function act(fn: () => Promise<Invoice>, message: string) {
    setBusy(true); setError(''); setNotice('');
    try { setInv(await fn()); setNotice(message); setModal(''); }
    catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  }

  async function issue() {
    if (!confirm('Issue this invoice? It will get a permanent number and can no longer be edited.')) return;
    setBusy(true); setError(''); setNotice(''); setFbrResult(null);
    try {
      const r = await api<Invoice>(`/invoices/${id}/issue`, { method: 'POST' });
      if (r.fbr_result) setFbrResult(r.fbr_result);
      setNotice(r.fbr_result?.outcome === 'valid' ? `Invoice issued and reported to FBR (${r.fbr_result.fbr_invoice_number}).` : 'Invoice issued.');
      load();
    } catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!confirm('Delete this draft? This cannot be undone.')) return;
    setBusy(true);
    try { await api(`/invoices/${id}`, { method: 'DELETE' }); router.push('/dashboard/invoices'); }
    catch (e) { setError(errText(e)); setBusy(false); }
  }

  if (!inv) return error ? <ErrorAlert message={error} /> : <Loading rows={8} />;

  const open = inv.status === 'issued' || inv.status === 'partially_paid';
  const title = inv.invoice_number || 'Draft invoice';
  const seller = biz?.display_name || biz?.legal_name;

  return (
    <>
      <div className="pageHead noPrint">
        <div>
          <div className="crumb"><Link href="/dashboard/invoices">Invoices</Link> / {title}</div>
          <h1 style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{title} <StatusBadge status={inv.status} dueDate={inv.due_date} /></h1>
        </div>
        <div className="actions">
          {inv.status === 'draft' && <>
            <button className="b danger" onClick={remove} disabled={busy}>Delete draft</button>
            <Link className="b" href={`/dashboard/invoices/edit?id=${id}`}>Edit</Link>
            <button className="b primary" onClick={issue} disabled={busy}>Issue invoice</button>
          </>}
          {open && <button className="b primary" onClick={() => setModal('pay')}>Record payment</button>}
          {(inv.status === 'draft' || inv.status === 'issued') && inv.fbr_status !== 'submitted' && <button className="b danger" onClick={() => setModal('void')}>Void</button>}
          {inv.status !== 'draft' && <button className="b" onClick={() => window.print()}>Print / PDF</button>}
        </div>
      </div>

      <ErrorAlert message={error} />
      {notice && <div className="alert ok" role="status">{notice}</div>}
      {inv.status === 'draft' && <div className="alert info noPrint">This is a draft. It gets an invoice number when you issue it.</div>}
      {inv.status === 'voided' && <div className="alert error">This invoice is void and no longer counts towards sales or tax.</div>}
      {inv.fbr?.active && <FbrPanel inv={inv} result={fbrResult} busy={busy} onCall={fbrCall} />}

      <div className="paper">
        <div className="ph">
          <div>
            <img className="paperLogo" src="/brand/logo-on-light.png" alt="Hisaab" width="490" height="146" />
            <h2>{inv.status === 'draft' ? 'DRAFT' : 'SALES TAX INVOICE'}</h2>
            <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.6 }}>
              <strong style={{ fontSize: 15 }}>{seller}</strong><br />
              {biz?.address && <>{biz.address}{biz.city ? `, ${biz.city}` : ''}<br /></>}
              {biz?.ntn && <>NTN: {biz.ntn}<br /></>}
              {biz?.strn && <>STRN: {biz.strn}<br /></>}
              {biz?.phone}
            </div>
          </div>
          <div className="meta">
            <div><b>Invoice no.</b> {inv.invoice_number || '—'}</div>
            <div><b>Date</b> {date(inv.issue_date)}</div>
            <div><b>Due</b> {date(inv.due_date)}</div>
          </div>
        </div>

        <div className="parties">
          <div>
            <b>Bill to</b>
            <strong>{inv.customer.name}</strong><br />
            {inv.customer.address && <>{inv.customer.address}<br /></>}
            {inv.customer.city && <>{inv.customer.city}<br /></>}
            {inv.customer.ntn && <>NTN/CNIC: {inv.customer.ntn}<br /></>}
            {inv.customer.strn && <>STRN: {inv.customer.strn}<br /></>}
            {inv.customer.phone}
          </div>
          <div>
            <b>Amount due</b>
            <strong style={{ fontSize: 22 }}>{money(inv.status === 'draft' ? inv.grand_total : inv.balance_due)}</strong>
          </div>
        </div>

        <div className="tableWrap" style={{ border: 0, boxShadow: 'none' }}>
          <table className="t">
            <thead><tr><th>#</th><th>Description</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Value excl. tax</th><th className="num">Tax</th><th className="num">Total</th></tr></thead>
            <tbody>
              {inv.items.map((it, i) => (
                <tr key={it.id}>
                  <td className="muted">{i + 1}</td>
                  <td>{it.description}{it.hs_code && <div className="muted" style={{ fontSize: 12 }}>HS {it.hs_code}</div>}</td>
                  <td className="num">{Number(it.quantity)} {it.uom}</td>
                  <td className="num">{money(it.unit_price)}</td>
                  <td className="num">{money(it.line_subtotal)}</td>
                  <td className="num">{money(it.tax_amount)}<div className="muted" style={{ fontSize: 12 }}>{Number(it.tax_rate)}%</div></td>
                  <td className="num">{money(it.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="totals" style={{ marginTop: 18 }}>
          <div><span>Value excluding tax</span><span>{money(inv.subtotal)}</span></div>
          <div><span>Sales tax</span><span>{money(inv.tax_total)}</span></div>
          <div className="grand"><span>Total</span><span>{money(inv.grand_total)}</span></div>
          {Number(inv.amount_paid) > 0 && <>
            <div><span>Paid</span><span>− {money(inv.amount_paid)}</span></div>
            <div style={{ fontWeight: 700 }}><span>Balance due</span><span>{money(inv.balance_due)}</span></div>
          </>}
        </div>

        {inv.notes && <div className="foot" style={{ whiteSpace: 'pre-wrap', color: 'var(--ink-2)' }}>{inv.notes}</div>}
        {inv.fbr_invoice_number
          ? <FbrStamp number={inv.fbr_invoice_number} environment={inv.fbr_environment} />
          : <div className="foot">Generated by Hisaab.{inv.status !== 'draft' && ' Not reported to FBR.'}</div>}
      </div>

      {inv.payments.length > 0 && (
        <div className="card noPrint" style={{ marginTop: 16 }}>
          <h2>Payments received</h2>
          <table className="t">
            <thead><tr><th>Receipt</th><th>Date</th><th>Method</th><th>Reference</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {inv.payments.map((p) => (
                <tr key={p.id}><td>{p.receipt_number}</td><td>{date(p.payment_date)}</td><td>{methodLabel(p.method)}</td><td className="muted">{p.reference || '—'}</td><td className="num">{money(p.amount)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal === 'pay' && <PaymentModal balance={inv.balance_due} busy={busy} onClose={() => setModal('')}
        onSave={(body) => act(() => api<Invoice>(`/invoices/${id}/payments`, { method: 'POST', body }), 'Payment recorded.')} />}
      {modal === 'void' && <VoidModal busy={busy} onClose={() => setModal('')}
        onSave={(reason) => act(() => api<Invoice>(`/invoices/${id}/void`, { method: 'POST', body: { reason } }), 'Invoice voided.')} />}
    </>
  );
}

function PaymentModal({ balance, busy, onClose, onSave }: { balance: string; busy: boolean; onClose: () => void; onSave: (b: object) => void }) {
  const [f, setF] = useState({ amount: String(Number(balance)), payment_date: today(), method: 'bank_transfer', reference: '', notes: '' });
  const submit = (e: FormEvent) => { e.preventDefault(); onSave({ ...f, amount: Number(f.amount), reference: f.reference || null, notes: f.notes || null }); };
  return (
    <Modal title="Record payment" onClose={onClose} footer={<>
      <button className="b ghost" onClick={onClose}>Cancel</button>
      <button className="b primary" form="payForm" disabled={busy}>{busy ? 'Saving…' : 'Record payment'}</button>
    </>}>
      <form id="payForm" className="form" onSubmit={submit}>
        <Field label="Amount (Rs)" hint={`Balance due: ${money(balance)}`}>
          <input type="number" step="0.01" min="0.01" max={Number(balance)} required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        </Field>
        <Field label="Date received"><input type="date" max={today()} required value={f.payment_date} onChange={(e) => setF({ ...f, payment_date: e.target.value })} /></Field>
        <Field label="Method">
          <select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
            {PAYMENT_METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="Reference" hint="Cheque no., transaction ID…"><input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
        <Field label="Notes" full><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </form>
    </Modal>
  );
}

function VoidModal({ busy, onClose, onSave }: { busy: boolean; onClose: () => void; onSave: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Modal title="Void invoice" onClose={onClose} footer={<>
      <button className="b ghost" onClick={onClose}>Keep invoice</button>
      <button className="b danger" form="voidForm" disabled={busy || reason.trim().length < 5}>{busy ? 'Voiding…' : 'Void invoice'}</button>
    </>}>
      <form id="voidForm" onSubmit={(e) => { e.preventDefault(); onSave(reason.trim()); }}>
        <p style={{ marginTop: 0 }}>A void invoice keeps its number for your records but no longer counts towards sales or tax. This cannot be undone.</p>
        <Field label="Reason" hint="At least 5 characters, e.g. “Order cancelled by customer”">
          <textarea rows={3} required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

function FbrPanel({ inv, result, busy, onCall }: { inv: Invoice; result: FbrResult | null; busy: boolean; onCall: (k: 'validate' | 'submit') => void }) {
  const [label, tone] = FBR_STATUS[inv.fbr_status] || [inv.fbr_status, 'draft'];
  const problems = inv.fbr?.problems || [];
  const canSend = inv.status !== 'draft' && inv.status !== 'voided' && inv.fbr_status !== 'submitted' && inv.fbr_status !== 'submitting';
  return (
    <div className="card fbrPanel noPrint">
      <div className="fbrHead">
        <div>
          <h2>FBR Digital Invoicing {inv.fbr?.environment === 'sandbox' && <span className="badge issued">Sandbox</span>}</h2>
          <span className={'badge ' + tone}>{label}</span>
          {inv.fbr_invoice_number && <span className="mono" style={{ marginLeft: 8 }}>{inv.fbr_invoice_number}</span>}
        </div>
        <div className="actions">
          {inv.status !== 'voided' && inv.fbr_status !== 'submitted' && <button className="b" disabled={busy || problems.length > 0} onClick={() => onCall('validate')}>Check with FBR</button>}
          {canSend && <button className="b primary" disabled={busy || problems.length > 0} onClick={() => onCall('submit')}>{inv.fbr_status === 'not_submitted' ? 'Report to FBR' : 'Send to FBR again'}</button>}
        </div>
      </div>
      {problems.length > 0 && <>
        <p className="muted" style={{ margin: '10px 0 0' }}>Fix these before {inv.status === 'draft' ? 'issuing' : 'sending'}:</p>
        <ul className="fbrErrors">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
      </>}
      {result && result.outcome !== 'valid' && <>
        <p className="muted" style={{ margin: '10px 0 0' }}>{result.outcome === 'invalid' ? 'FBR did not accept the invoice:' : 'Could not complete the request:'}</p>
        <FbrErrors errors={result.errors} />
      </>}
    </div>
  );
}
