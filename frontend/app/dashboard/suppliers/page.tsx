'use client';

import ResourcePage from '@/components/ResourcePage';
import { partyFields } from '@/components/partyFields';

const s = (v: unknown) => (v ? String(v) : '—');

export default function Suppliers() {
  return (
    <ResourcePage
      endpoint="/suppliers"
      title="Suppliers"
      singular="Supplier"
      description="Vendors you buy from. Purchase bills are coming in a later release."
      emptyText="Keep your vendors' contact and tax details in one place."
      fields={partyFields}
      columns={[
        { label: 'Name', render: (r) => <b>{s(r.name)}</b> },
        { label: 'NTN / CNIC', render: (r) => s(r.ntn) },
        { label: 'Phone', render: (r) => s(r.phone) },
        { label: 'City', render: (r) => s(r.city) },
      ]}
    />
  );
}
