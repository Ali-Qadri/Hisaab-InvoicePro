'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export type FbrError = { item: string | null; code: string | null; message: string };
export type FbrResult = { outcome: 'valid' | 'invalid' | 'error'; fbr_invoice_number: string | null; dated: string | null; errors: FbrError[] };

export const FBR_STATUS: Record<string, [string, string]> = {
  not_submitted: ['Not sent to FBR', 'draft'],
  submitting: ['Sending to FBR…', 'issued'],
  submitted: ['Reported to FBR', 'paid'],
  rejected: ['Rejected by FBR', 'overdue'],
  failed: ['FBR not reached', 'overdue'],
};

/**
 * FBR requires each invoice to carry a QR code of its FBR invoice number:
 * QR version 2 (25×25 modules), printed at 1 × 1 inch (PRAL DI API spec v1.12, section 6).
 */
export function FbrQr({ value }: { value: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(value, { type: 'svg', version: 2, errorCorrectionLevel: 'M', margin: 0 })
      .then(setSvg)
      .catch(() => setSvg(''));
  }, [value]);
  if (!svg) return null;
  return <div className="fbrQr" role="img" aria-label={`FBR QR code for invoice ${value}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** The FBR Digital Invoicing logo and QR block printed on reported invoices. */
export function FbrStamp({ number, environment }: { number: string; environment: string | null }) {
  // Shows the official logo once it is placed at public/brand/fbr-digital-invoicing.png; a text mark until then.
  const [logo, setLogo] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(true);
    img.src = '/brand/fbr-digital-invoicing.png';
  }, []);
  const sandbox = environment === 'sandbox';
  return (
    <div className={`fbrStamp${sandbox ? ' sandbox' : ''}`}>
      <FbrQr value={number} />
      <div className="fbrStampText">
        <b>FBR Invoice No.</b>
        <span className="mono">{number}</span>
        {sandbox
          ? <small className="sandboxTag">SANDBOX TEST: not a valid tax invoice</small>
          : <span className="fbrVerified">Verified <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
      </div>
      {logo
        ? <img src="/brand/fbr-digital-invoicing.png" alt="FBR Digital Invoicing System" />
        : <div className="fbrMark">FBR<br /><small>Digital Invoicing System</small></div>}
    </div>
  );
}

export function FbrErrors({ errors }: { errors: FbrError[] }) {
  if (!errors.length) return null;
  return (
    <ul className="fbrErrors">
      {errors.map((e, i) => (
        <li key={i}>
          {e.item && <b>Line {e.item}: </b>}
          {e.message}
          {e.code && e.code !== 'local' && <span className="muted"> (FBR code {e.code})</span>}
        </li>
      ))}
    </ul>
  );
}
