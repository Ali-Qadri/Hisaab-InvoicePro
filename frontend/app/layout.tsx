import './globals.css';
import { Geist_Mono, Instrument_Sans } from 'next/font/google';
import { CookieNotice } from '@/components/CookieNotice';

// Both faces are served from this site (next/font downloads them at build time), so visitors' browsers never call Google.
const sans = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-instrument', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-geist-mono', display: 'swap' });

export const metadata = {
  title: 'Hisaab | Sales tax invoicing and FBR Digital Invoicing for Pakistan',
  description: 'Invoicing, payments and tax reports for sales tax registered businesses in Pakistan, with invoices reported to FBR Digital Invoicing as you issue them.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`}><body>{children}<CookieNotice /></body></html>;
}
