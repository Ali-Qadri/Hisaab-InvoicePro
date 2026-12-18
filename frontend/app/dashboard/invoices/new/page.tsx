'use client';

import InvoiceForm from '@/components/InvoiceForm';

export default function NewInvoice() {
  return (
    <>
      <div className="pageHead">
        <div>
          <h1>New invoice</h1>
          <p>Save as a draft to finish later, or issue it now to give it a number.</p>
        </div>
      </div>
      <InvoiceForm />
    </>
  );
}
