'use client';

import ResourcePage from '@/components/ResourcePage';

const s = (v: unknown) => (v ? String(v) : '—');

export default function Branches() {
  return (
    <ResourcePage
      endpoint="/branches"
      title="Branches"
      singular="Branch"
      description="Your shops, offices or warehouses."
      emptyText="Add a branch if you operate from more than one location."
      fields={[
        { name: 'name', label: 'Branch name', required: true },
        { name: 'branch_code', label: 'Code', placeholder: 'KHI-01' },
        { name: 'city', label: 'City' },
        { name: 'phone', label: 'Phone', type: 'tel' },
        { name: 'address', label: 'Address', type: 'textarea' },
      ]}
      columns={[
        { label: 'Branch', render: (r) => <b>{s(r.name)}</b> },
        { label: 'Code', render: (r) => s(r.branch_code) },
        { label: 'City', render: (r) => s(r.city) },
        { label: 'Phone', render: (r) => s(r.phone) },
      ]}
    />
  );
}
