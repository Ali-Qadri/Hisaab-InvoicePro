'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import InvoiceForm, { InvoiceInput } from '@/components/InvoiceForm';
import { ErrorAlert, Loading } from '@/components/ui';
import { api } from '@/lib/api';

export default function EditInvoicePage() {
  return <Suspense fallback={<Loading rows={6} />}><EditInvoice /></Suspense>;
}

function EditInvoice() {
  const id = useSearchParams().get('id') || '';
  const [inv, setInv] = useState<(InvoiceInput & { status: string }) | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<InvoiceInput & { status: string }>(`/invoices/${id}`).then(setInv).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <ErrorAlert message={error} />;
  if (!inv) return <Loading rows={6} />;
  if (inv.status !== 'draft') return <ErrorAlert message="Only draft invoices can be edited. Issued invoices are final." />;

  return (
    <>
      <div className="pageHead"><div><h1>Edit draft</h1><p>Changes are saved when you press Save draft.</p></div></div>
      <InvoiceForm initial={{ ...inv, id }} />
    </>
  );
}
