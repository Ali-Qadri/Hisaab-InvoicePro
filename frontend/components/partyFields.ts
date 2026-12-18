import type { FieldDef } from '@/components/ResourcePage';

/** Shared form fields for customers and suppliers. */
export const partyFields: FieldDef[] = [
  { name: 'name', label: 'Name', required: true, full: true, placeholder: 'Business or person name' },
  { name: 'ntn', label: 'NTN or CNIC', hint: 'e.g. 1234567-8, or a 13-digit CNIC', placeholder: '1234567-8' },
  { name: 'strn', label: 'STRN', hint: '13 digits, if sales-tax registered' },
  { name: 'phone', label: 'Phone / WhatsApp', type: 'tel', placeholder: '+92 300 1234567' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'city', label: 'City', placeholder: 'Karachi' },
  { name: 'address', label: 'Address', type: 'textarea' },
];
