const pkr = new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pkr0 = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

export function money(value: number | string | null | undefined, decimals = true): string {
  const n = Number(value || 0);
  return 'Rs ' + (decimals ? pkr.format(n) : pkr0.format(n));
}

export function date(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? value + 'T00:00:00' : value);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  issued: 'Unpaid',
  partially_paid: 'Partly paid',
  paid: 'Paid',
  voided: 'Void',
};

export const PAYMENT_METHODS: [string, string][] = [
  ['bank_transfer', 'Bank transfer'],
  ['raast', 'Raast'],
  ['cash', 'Cash'],
  ['cheque', 'Cheque'],
  ['jazzcash', 'JazzCash'],
  ['easypaisa', 'Easypaisa'],
  ['card', 'Card'],
  ['other', 'Other'],
];

export const PROVINCES = [
  'Sindh',
  'Punjab',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Gilgit-Baltistan',
  'Azad Jammu and Kashmir',
];

/** FBR Digital Invoicing sale types (PRAL DI API v1.12). Must match the backend's FbrCatalog::SALE_TYPES. */
export const FBR_SALE_TYPES = [
  'Goods at standard rate (default)', 'Goods at Reduced Rate', 'Exempt Goods', 'Goods at zero-rate', '3rd Schedule Goods',
  'Goods (FED in ST Mode)', 'Services', 'Services (FED in ST Mode)', 'Telecommunication services', 'Processing/ Conversion of Goods',
  'Mobile Phones', 'Electric Vehicle', 'Cement /Concrete Block', 'Potassium Chlorate', 'Goods as per SRO.297(|)/2023',
  'Non-Adjustable Supplies', 'Steel Melting and re-rolling', 'Ship breaking', 'Toll Manufacturing', 'Petroleum Products',
  'Electricity Supply to Retailers', 'Gas to CNG stations', 'CNG Sales',
];
