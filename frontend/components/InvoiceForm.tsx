'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ErrorAlert, Field, Loading } from '@/components/ui';
import { api, ApiError, Paginated } from '@/lib/api';
import { money, today } from '@/lib/format';

type Customer = { id: string; name: string };
type Product = { id: string; name: string; unit_price: string; tax_rate: string; uom: string; hs_code: string | null };
type Line = { key: number; product_id: string; description: string; quantity: string; unit_price: string; tax_rate: string; uom: string; hs_code: string };

export type InvoiceInput = {
  id?: string;
  customer_id: string;
  issue_date: string;
  due_date: string | null;
  notes: string | null;
  items: { product_id: string | null; description: string; quantity: string; unit_price: string; tax_rate: string; uom: string | null; hs_code: string | null }[];
};

let seq = 0;
const blank = (): Line => ({ key: ++seq, product_id: '', description: '', quantity: '1', unit_price: '', tax_rate: '18', uom: 'pcs', hs_code: '' });

/** Mirrors the server's integer-paisa maths so the preview matches what will be saved. */
function lineCalc(l: Line) {
  const base = Math.round(Number(l.quantity || 0) * Number(l.unit_price || 0) * 100);
  const tax = Math.round((base * Number(l.tax_rate || 0)) / 100);
  return { base, tax };
}

export default function InvoiceForm({ initial }: { initial?: InvoiceInput }) {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState(initial?.customer_id || '');
  const [issueDate, setIssueDate] = useState(initial?.issue_date?.slice(0, 10) || today());
  const [dueDate, setDueDate] = useState(initial?.due_date?.slice(0, 10) || today(15));
  const [notes, setNotes] = useState(initial?.notes || '');
  const [lines, setLines] = useState<Line[]>(() =>
    initial?.items.length
      ? initial.items.map((i) => ({
          key: ++seq,
          product_id: i.product_id || '',
          description: i.description,
          quantity: String(Number(i.quantity)),
          unit_price: String(Number(i.unit_price)),
          tax_rate: String(Number(i.tax_rate)),
          uom: i.uom || '',
          hs_code: i.hs_code || '',
        }))
      : [blank()],
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'' | 'draft' | 'issue'>('');

  useEffect(() => {
    Promise.all([
      api<Paginated<Customer>>('/customers?per_page=100&status=active'),
      api<Paginated<Product>>('/products?per_page=100&status=active'),
    ])
      .then(([c, p]) => { setCustomers(c.data); setProducts(p.data); })
      .catch((e) => setError(e.message));
  }, []);

  const totals = useMemo(() => {
    let base = 0, tax = 0;
    for (const l of lines) { const c = lineCalc(l); base += c.base; tax += c.tax; }
    return { base: base / 100, tax: tax / 100, grand: (base + tax) / 100 };
  }, [lines]);

  function set(key: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function pickProduct(key: number, id: string) {
    const p = products.find((x) => x.id === id);
    if (!p) return set(key, { product_id: '' });
    set(key, { product_id: p.id, description: p.name, unit_price: String(Number(p.unit_price)), tax_rate: String(Number(p.tax_rate)), uom: p.uom, hs_code: p.hs_code || '' });
  }

  async function save(e: FormEvent, issue: boolean) {
    e.preventDefault();
    setError('');
    if (!customerId) return setError('Choose a customer.');
    if (lines.some((l) => !l.description.trim() || Number(l.quantity) <= 0 || l.unit_price === '')) {
      return setError('Every line needs a description, a quantity above zero and a price.');
    }
    if (issue && !confirm('Issue this invoice? It will get a permanent number and can no longer be edited.')) return;
    setBusy(issue ? 'issue' : 'draft');
    const body = {
      customer_id: customerId,
      issue_date: issueDate,
      due_date: dueDate || null,
      notes: notes || null,
      items: lines.map((l) => ({
        product_id: l.product_id || null,
        description: l.description.trim(),
        quantity: Number(l.quantity),
        unit_price: Number(l.unit_price),
        tax_rate: Number(l.tax_rate),
        uom: l.uom || null,
        hs_code: l.hs_code || null,
      })),
    };
    try {
      let inv: { id: string; issue_error?: string };
      if (initial?.id) {
        inv = await api<{ id: string }>(`/invoices/${initial.id}`, { method: 'PUT', body });
        if (issue) await api(`/invoices/${inv.id}/issue`, { method: 'POST' });
      } else {
        inv = await api<{ id: string; issue_error?: string }>('/invoices', { method: 'POST', body: { ...body, issue } });
      }
      if (inv.issue_error) sessionStorage.setItem('hisaab_issue_error', inv.issue_error);
      router.push(`/dashboard/invoices/view?id=${inv.id}`);
    } catch (err) {
      const fields = err instanceof ApiError ? Object.values(err.fields).flat() : [];
      setError(fields.length ? fields.join(' ') : (err as Error).message);
      setBusy('');
    }
  }

  if (!customers) return error ? <ErrorAlert message={error} /> : <Loading rows={6} />;

  if (customers.length === 0) {
    return (
      <div className="card empty">
        <h3>Add a customer first</h3>
        <p>Every invoice needs a customer. It only takes a few seconds.</p>
        <Link href="/dashboard/customers" className="b primary">Add customer</Link>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => save(e, false)}>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form">
          <Field label="Customer" full>
            <select required value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Choose a customer…</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Invoice date"><input type="date" required value={issueDate} onChange={(e) => setIssueDate(e.target.value)} /></Field>
          <Field label="Due date" hint="When you expect to be paid"><input type="date" min={issueDate} value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Items</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="lines">
            <thead>
              <tr><th style={{ minWidth: 240 }}>Item</th><th>Qty</th><th>Unit</th><th>Price (Rs)</th><th>Tax %</th><th className="num">Amount</th><th><span className="sr-only">Remove</span></th></tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const c = lineCalc(l);
                return (
                  <tr key={l.key}>
                    <td>
                      {products.length > 0 && (
                        <select aria-label={`Line ${i + 1} product`} value={l.product_id} onChange={(e) => pickProduct(l.key, e.target.value)} style={{ marginBottom: 6, width: '100%' }}>
                          <option value="">Custom item…</option>
                          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      )}
                      <input aria-label={`Line ${i + 1} description`} placeholder="Description" value={l.description} onChange={(e) => set(l.key, { description: e.target.value })} style={{ width: '100%' }} />
                    </td>
                    <td className="num"><input aria-label={`Line ${i + 1} quantity`} type="number" min="0" step="any" value={l.quantity} onChange={(e) => set(l.key, { quantity: e.target.value })} style={{ width: 80 }} /></td>
                    <td><input aria-label={`Line ${i + 1} unit`} value={l.uom} onChange={(e) => set(l.key, { uom: e.target.value })} style={{ width: 70 }} /></td>
                    <td className="num"><input aria-label={`Line ${i + 1} price`} type="number" min="0" step="0.01" value={l.unit_price} onChange={(e) => set(l.key, { unit_price: e.target.value })} style={{ width: 110 }} /></td>
                    <td className="num"><input aria-label={`Line ${i + 1} tax rate`} type="number" min="0" max="100" step="0.01" value={l.tax_rate} onChange={(e) => set(l.key, { tax_rate: e.target.value })} style={{ width: 70 }} /></td>
                    <td className="num" style={{ paddingTop: products.length ? 46 : 14, whiteSpace: 'nowrap' }}>{money((c.base + c.tax) / 100)}</td>
                    <td>
                      <button type="button" className="b ghost sm" aria-label={`Remove line ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} style={{ marginTop: products.length ? 40 : 4 }}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button type="button" className="b sm" onClick={() => setLines((ls) => [...ls, blank()])} style={{ margin: '10px 0 18px' }}>+ Add line</button>
        <div className="totals">
          <div><span>Subtotal</span><span>{money(totals.base)}</span></div>
          <div><span>Sales tax</span><span>{money(totals.tax)}</span></div>
          <div className="grand"><span>Total</span><span>{money(totals.grand)}</span></div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <Field label="Notes for the customer" hint="Bank details, payment terms or a thank-you note" full>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} />
        </Field>
      </div>

      <ErrorAlert message={error} />
      <div className="actions" style={{ justifyContent: 'flex-end' }}>
        <Link href={initial?.id ? `/dashboard/invoices/view?id=${initial.id}` : '/dashboard/invoices'} className="b ghost">Cancel</Link>
        <button type="submit" className="b" disabled={!!busy}>{busy === 'draft' ? 'Saving…' : 'Save draft'}</button>
        <button type="button" className="b primary" disabled={!!busy} onClick={(e) => save(e as unknown as FormEvent, true)}>{busy === 'issue' ? 'Issuing…' : 'Save & issue'}</button>
      </div>
    </form>
  );
}
