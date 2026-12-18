'use client';

import ResourcePage from '@/components/ResourcePage';
import { partyFields } from '@/components/partyFields';
import { PROVINCES } from '@/lib/format';

const s = (v: unknown) => (v ? String(v) : '—');

// Province and registration type are required by FBR Digital Invoicing for every buyer.
const customerFields = [
  ...partyFields.slice(0, 3),
  { name: 'registration_type', label: 'Sales tax status', type: 'select' as const, required: true, hint: 'Registered buyers need an NTN or CNIC', options: [['unregistered', 'Unregistered'], ['registered', 'Registered for sales tax']] as [string, string][] },
  { name: 'province', label: 'Province', type: 'select' as const, options: PROVINCES.map((p) => [p, p] as [string, string]) },
  ...partyFields.slice(3),
];

export default function Customers() {
  return (
    <ResourcePage
      endpoint="/customers"
      title="Customers"
      singular="Customer"
      description="People and businesses you invoice."
      emptyText="Add a customer to start invoicing them."
      defaults={{ registration_type: 'unregistered' }}
      fields={customerFields}
      columns={[
        { label: 'Name', render: (r) => <b>{s(r.name)}</b> },
        { label: 'NTN / CNIC', render: (r) => s(r.ntn) },
        { label: 'Phone', render: (r) => s(r.phone) },
        { label: 'City', render: (r) => s(r.city) },
        { label: 'Sales tax', render: (r) => (r.registration_type === 'registered' ? 'Registered' : 'Unregistered') },
      ]}
    />
  );
}
