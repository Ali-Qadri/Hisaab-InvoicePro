'use client';

import ResourcePage from '@/components/ResourcePage';
import { FBR_SALE_TYPES, money } from '@/lib/format';

export default function Products() {
  return (
    <ResourcePage
      endpoint="/products"
      title="Products & services"
      singular="Product"
      description="Items you sell. Price and tax rate fill in automatically on invoices."
      emptyText="Add the goods or services you sell so invoices fill themselves in."
      defaults={{ uom: 'pcs', tax_rate: '18', sale_type: 'goods' }}
      fields={[
        { name: 'name', label: 'Name', required: true, full: true },
        { name: 'sale_type', label: 'Type', type: 'select', required: true, options: [['goods', 'Goods'], ['services', 'Services']] },
        { name: 'uom', label: 'Unit', required: true, hint: 'Use FBR unit names, e.g. pcs, KG, Litre' },
        { name: 'unit_price', label: 'Price (Rs, excl. tax)', type: 'number', step: '0.01', required: true },
        { name: 'tax_rate', label: 'Sales tax rate (%)', type: 'number', step: '0.01', required: true, hint: 'Confirm the correct rate for this item with your tax advisor.' },
        { name: 'sku', label: 'SKU / code' },
        { name: 'hs_code', label: 'HS / PCT code', hint: 'Required by FBR, e.g. 0101.2100' },
        { name: 'fbr_sale_type', label: 'FBR sale type', type: 'select', hint: 'Leave blank for standard rate goods or services', options: FBR_SALE_TYPES.map((t) => [t, t] as [string, string]) },
        { name: 'description', label: 'Description', type: 'textarea' },
      ]}
      columns={[
        { label: 'Name', render: (r) => <b>{String(r.name)}</b> },
        { label: 'Type', render: (r) => (r.sale_type === 'services' ? 'Service' : 'Goods') },
        { label: 'Unit', render: (r) => String(r.uom) },
        { label: 'Price', num: true, render: (r) => money(r.unit_price as string) },
        { label: 'Tax', num: true, render: (r) => `${Number(r.tax_rate)}%` },
      ]}
    />
  );
}
