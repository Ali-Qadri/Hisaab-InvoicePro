'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Empty, ErrorAlert, Field, Loading, Modal } from '@/components/ui';
import { api, ApiError, Paginated } from '@/lib/api';

export type FieldDef = {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'number' | 'select' | 'textarea';
  options?: [string, string][];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  full?: boolean;
  step?: string;
};

export type Column = { label: string; render: (row: Row) => React.ReactNode; num?: boolean };
type Row = Record<string, unknown> & { id: string; is_active?: boolean };

export default function ResourcePage(props: {
  endpoint: string;
  title: string;
  singular: string;
  description: string;
  fields: FieldDef[];
  columns: Column[];
  emptyText: string;
  defaults?: Record<string, string>;
}) {
  const { endpoint, title, singular, fields, columns } = props;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Row | 'new' | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const q = new URLSearchParams({ page: String(page), status, search });
      const res = await api<Paginated<Row>>(`${endpoint}?${q}`);
      setRows(res.data);
      setTotal(res.total);
      setLastPage(res.last_page);
    } catch (e) {
      setError((e as Error).message);
      setRows([]);
    }
  }, [endpoint, page, status, search]);

  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  async function toggleActive(row: Row) {
    const activate = !row.is_active;
    if (!activate && !window.confirm(`Deactivate this ${singular.toLowerCase()}? It will be hidden from new invoices but kept on past ones.`)) return;
    try {
      if (activate) await api(`${endpoint}/${row.id}`, { method: 'PATCH', body: { is_active: true } });
      else await api(`${endpoint}/${row.id}`, { method: 'DELETE' });
      setNotice(`${singular} ${activate ? 'reactivated' : 'deactivated'}.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <div className="pageHead">
        <div>
          <h1>{title}</h1>
          <p>{props.description}</p>
        </div>
        <button className="b primary" onClick={() => setEditing('new')}>+ Add {singular.toLowerCase()}</button>
      </div>

      <div className="toolbar">
        <input type="search" placeholder={`Search ${title.toLowerCase()}…`} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label={`Search ${title}`} />
        <div className="tabs" role="tablist">
          {(['active', 'inactive'] as const).map((s) => (
            <button key={s} role="tab" aria-selected={status === s} className={status === s ? 'on' : ''} onClick={() => { setStatus(s); setPage(1); }}>
              {s === 'active' ? 'Active' : 'Deactivated'}
            </button>
          ))}
        </div>
      </div>

      {notice && <div className="alert ok" role="status">{notice}</div>}
      <ErrorAlert message={error} />

      {rows === null ? (
        <Loading />
      ) : rows.length === 0 ? (
        <div className="card">
          {search || status === 'inactive' ? (
            <Empty title="Nothing found" text="Try a different search or filter." />
          ) : (
            <Empty title={`No ${title.toLowerCase()} yet`} text={props.emptyText} action={<button className="b primary" onClick={() => setEditing('new')}>Add {singular.toLowerCase()}</button>} />
          )}
        </div>
      ) : (
        <>
          <div className="tableWrap">
            <table className="t">
              <thead>
                <tr>
                  {columns.map((c) => <th key={c.label} className={c.num ? 'num' : ''}>{c.label}</th>)}
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    {columns.map((c) => <td key={c.label} className={c.num ? 'num' : ''}>{c.render(row)}</td>)}
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button className="b sm" onClick={() => setEditing(row)}>Edit</button>{' '}
                      <button className={'b sm' + (row.is_active ? ' danger' : '')} onClick={() => toggleActive(row)}>
                        {row.is_active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="toolbar" style={{ marginTop: 12, justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--muted)' }}>{total} {total === 1 ? singular.toLowerCase() : title.toLowerCase()}</span>
            {lastPage > 1 && (
              <div className="actions">
                <button className="b sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span style={{ alignSelf: 'center' }}>Page {page} of {lastPage}</span>
                <button className="b sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </div>
        </>
      )}

      {editing && (
        <RecordForm
          endpoint={endpoint}
          singular={singular}
          fields={fields}
          record={editing === 'new' ? null : editing}
          defaults={props.defaults}
          onClose={() => setEditing(null)}
          onSaved={(msg) => { setEditing(null); setNotice(msg); load(); }}
        />
      )}
    </>
  );
}

function RecordForm({ endpoint, singular, fields, record, defaults, onClose, onSaved }: {
  endpoint: string; singular: string; fields: FieldDef[]; record: Row | null; defaults?: Record<string, string>;
  onClose: () => void; onSaved: (msg: string) => void;
}) {
  const initial: Record<string, string> = {};
  fields.forEach((f) => {
    const v = record?.[f.name];
    initial[f.name] = v === null || v === undefined ? defaults?.[f.name] ?? '' : String(v);
  });
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    const body: Record<string, string | null> = {};
    fields.forEach((f) => (body[f.name] = values[f.name].trim() === '' ? null : values[f.name].trim()));
    try {
      await api(record ? `${endpoint}/${record.id}` : endpoint, { method: record ? 'PUT' : 'POST', body });
      onSaved(`${singular} ${record ? 'updated' : 'added'}.`);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) setErrors(e.fields);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={record ? `Edit ${singular.toLowerCase()}` : `Add ${singular.toLowerCase()}`}
      onClose={onClose}
      footer={<>
        <button className="b" type="button" onClick={onClose}>Cancel</button>
        <button className="b primary" type="submit" form="recordForm" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </>}
    >
      <ErrorAlert message={error} />
      <form id="recordForm" className="form" onSubmit={submit} noValidate>
        {fields.map((f) => {
          const err = errors[f.name]?.[0];
          const common = {
            name: f.name,
            value: values[f.name],
            required: f.required,
            'aria-invalid': err ? true : undefined,
            placeholder: f.placeholder,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setValues({ ...values, [f.name]: e.target.value }),
          };
          return (
            <Field key={f.name} label={f.label + (f.required ? ' *' : '')} hint={f.hint} error={err} full={f.full || f.type === 'textarea'}>
              {f.type === 'select' ? (
                <select {...common}>
                  {!f.required && <option value="">—</option>}
                  {f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea {...common} />
              ) : (
                <input {...common} type={f.type || 'text'} step={f.step} inputMode={f.type === 'number' ? 'decimal' : undefined} />
              )}
            </Field>
          );
        })}
      </form>
    </Modal>
  );
}
