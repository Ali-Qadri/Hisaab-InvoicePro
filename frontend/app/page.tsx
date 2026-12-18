import QRCode from 'qrcode';
import './site/site.css';
import { AccountLinks } from './site/AccountLinks';
import { PHOTOS, PhotoCredits, SiteFooter, SiteNav, photoSrcSet } from './site/SiteChrome';
import { FbrPreview, InvoicesPreview, ProductsPreview, ReportsPreview } from './site/Previews';
import { Motion } from './site/Motion';

const LIFECYCLE = [
  ['Tax set per line', 'HS code, unit and sales tax rate on every item.'],
  ['Printed or saved as PDF', 'With your NTN, STRN and the buyer’s details.'],
  ['Paid in parts', 'Cash, bank transfer, cheque, card, Raast, JazzCash or Easypaisa.'],
];

const FBR = [
  ['Checked before it leaves', 'A missing NTN, province or HS code stops the issue and names the fix.'],
  ['Sandbox first', 'Pass PRAL’s test scenarios, then switch to production.'],
  ['Printed as FBR asks', 'The FBR invoice number and QR code on every copy.'],
  ['Reported once', 'An accepted invoice is never sent again or voided.'],
];

const WORKSPACE = [
  ['Customers and suppliers', 'NTN or CNIC, province and sales tax status for each.'],
  ['Products and services', 'HS codes, units, tax rates and FBR sale types.'],
  ['Branches', 'Several locations under one business.'],
  ['Business profile', 'NTN, STRN and address, printed on every invoice.'],
  ['Security', 'A separate workspace per business, an audit log, and sessions that end after 7 days.'],
];

// The four steps the dashboard's own setup checklist asks for after sign-up.
const SETUP = [
  ['Add your NTN and address', 'Printed on every invoice.'],
  ['Add your first customer', 'NTN or CNIC, and their province.'],
  ['Add a product or service', 'With its HS code and tax rate.'],
  ['Issue your first invoice', 'Reported to FBR once you connect.'],
];

// The sample invoice on the hero desk. Values read as samples: Example names, round amounts.
const SAMPLE_FBR_NO = '1234567DI1700000000001';
const SAMPLE_LINES = [
  { item: 'Surgical gloves, 40 boxes', hs: '4015.1900', value: 60000 },
  { item: 'Hand sanitiser, 24 cartons', hs: '3808.9400', value: 60000 },
];
const rs = (n: number) => n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function Home() {
  const qr = await QRCode.toString(SAMPLE_FBR_NO, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
  const net = SAMPLE_LINES.reduce((s, l) => s + l.value, 0);
  const tax = net * 0.18;

  return (
    <div className="mk mk-home">
      <a className="mk-skip" href="#main">Skip to content</a>
      <SiteNav />
      <Motion />
      <main id="main">
        <section className="mk-hero desk">
          <div className="container mk-hero-grid">
            <div className="mk-hero-copy">
              <h1>Sales tax invoices, reported to FBR.</h1>
              <p className="lead">Invoicing, payments and tax reports for registered Pakistani businesses.</p>
              <div className="mk-actions">
                <AccountLinks>
                  <a className="mk-btn" href="/signup">Create account</a>
                  <a className="mk-btn mk-btn-card" href="/login">Log in</a>
                </AccountLinks>
              </div>
            </div>

            <figure className="mk-hero-desk" data-tilt data-slot="hero-invoice" data-kind="product" data-alt="A printed Hisaab sales tax invoice with its FBR invoice number and QR code">
              <article className="sheet stock" aria-label="Sample sales tax invoice">
                <header className="sheet-head">
                  <div>
                    <p className="sheet-from">Example Trading Co.</p>
                    <p className="sheet-small">NTN 1234567-8, Karachi</p>
                  </div>
                  <p className="sheet-title">Sales tax invoice</p>
                </header>
                <dl className="sheet-meta">
                  <div><dt>Invoice</dt><dd className="fig">INV-2026-27-00025</dd></div>
                  <div><dt>Issued</dt><dd className="fig">01 Dec 2026</dd></div>
                  <div><dt>Buyer</dt><dd>Example Pharmacy, Lahore</dd></div>
                </dl>
                <table className="sheet-lines">
                  <thead><tr><th scope="col">Item</th><th scope="col">HS code</th><th scope="col" className="r">Value</th></tr></thead>
                  <tbody>
                    {SAMPLE_LINES.map((l) => (
                      <tr key={l.hs}><td>{l.item}</td><td className="fig">{l.hs}</td><td className="fig r">{rs(l.value)}</td></tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr><td colSpan={2}>Sales tax at 18%</td><td className="fig r">{rs(tax)}</td></tr>
                    <tr className="sheet-total"><td colSpan={2}>Total, Rs</td><td className="fig r">{rs(net + tax)}</td></tr>
                  </tfoot>
                </table>
                <footer className="sheet-fbr">
                  <span className="sheet-qr" role="img" aria-label="QR code for the FBR invoice number" dangerouslySetInnerHTML={{ __html: qr }} />
                  <div>
                    <p className="sheet-small">FBR invoice number</p>
                    <p className="fig sheet-fbrno">{SAMPLE_FBR_NO}</p>
                  </div>
                </footer>
                <p className="stamp">Reported to FBR</p>
              </article>
              <svg className="stamp-ink" aria-hidden="true" width="0" height="0" focusable="false">
                <filter id="press">
                  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
                  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.25" result="mask" />
                  <feComposite in="SourceGraphic" in2="mask" operator="in" />
                </filter>
              </svg>
            </figure>
          </div>
        </section>

        <section className="mk-section mk-tour">
          <div className="container">
            <div className="mk-head">
              <h2>From draft to paid, on one page.</h2>
              <p className="lead">Write the invoice, issue it, and record each payment as it comes in.</p>
            </div>
            <figure className="mk-demo">
              <InvoicesPreview />
              <figcaption>Sample invoices. Choose one to follow it from draft to paid.</figcaption>
            </figure>
            <dl className="mk-facts">
              {LIFECYCLE.map(([t, d]) => (
                <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mk-board" id="fbr">
          <div className="container mk-board-grid">
            <div className="mk-board-copy">
              <h2>Each invoice reaches FBR as you issue it.</h2>
              <p className="lead">Hisaab connects to FBR Digital Invoicing through PRAL, with your own security token.</p>
              <dl className="mk-ledger">
                {FBR.map(([t, d]) => (
                  <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
                ))}
              </dl>
            </div>
            <figure className="mk-demo">
              <FbrPreview />
              <figcaption>A sample invoice. Add the missing HS code, then issue it.</figcaption>
            </figure>
          </div>
        </section>

        <section className="mk-section">
          <div className="container">
            <div className="mk-head mk-head-split">
              <h2>For registered traders, from Karachi to Peshawar.</h2>
              <p className="lead">Traders, distributors and suppliers who issue sales tax invoices every day.</p>
            </div>
            <ul className="mk-photos">
              {PHOTOS.map((p, i) => (
                <li key={p.file}>
                  <figure>
                    <div className="mk-photo" data-slot={`photo-${i + 1}`} data-alt={p.alt}>
                      <img src={`${p.src}/1280px-${p.file}`} srcSet={photoSrcSet(p.src, p.file)} sizes={i === 0 ? '(max-width: 60rem) 100vw, 50vw' : '(max-width: 60rem) 50vw, 25vw'} width={p.w} height={p.h} alt={p.alt} loading="lazy" style={{ objectPosition: p.pos }} />
                    </div>
                    <figcaption>{p.caption}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
            <PhotoCredits />
          </div>
        </section>

        <section className="mk-section mk-reports">
          <div className="container mk-split">
            <figure className="mk-demo">
              <ReportsPreview />
              <figcaption>Sample figures for one half-year, in Rs.</figcaption>
            </figure>
            <div className="mk-split-copy">
              <h2>Your sales tax figures, already added up.</h2>
              <p className="lead">Sales tax by rate, sales by month and money owed by age, for any period.</p>
              <p className="mk-note">Only issued invoices count. Check the figures with your tax advisor before you file.</p>
            </div>
          </div>
        </section>

        <section className="mk-section mk-workspace" id="workspace">
          <div className="container">
            <div className="mk-head">
              <h2>NTN, STRN and HS codes, kept on file.</h2>
            </div>
            <div className="mk-work">
            <figure className="mk-demo">
              <ProductsPreview />
              <figcaption>Sample products. Search by name or HS code.</figcaption>
            </figure>
            <dl className="mk-rows">
              {WORKSPACE.map(([t, d]) => (
                <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
              ))}
            </dl>
            </div>
          </div>
        </section>

        <section className="mk-close" aria-labelledby="close-title">
          <div className="container">
            <div className="mk-cta" data-spot>
              <div className="mk-cta-copy">
                <h2 id="close-title">Bring your next invoice into Hisaab.</h2>
                <p className="lead">Sign up with your business name, email and province.</p>
                <div className="mk-actions">
                  <AccountLinks className="mk-btn mk-btn-invert">
                    <a className="mk-btn mk-btn-invert" href="/signup">Create account</a>
                    <a className="mk-btn mk-btn-line" href="/login">Log in</a>
                  </AccountLinks>
                </div>
              </div>
              <div className="mk-cta-steps">
                <p>After you sign up</p>
                <ol>
                  {SETUP.map(([title, note], i) => (
                    <li key={title}>
                      <span className="fig" aria-hidden="true">{i + 1}</span>
                      <div><b>{title}</b><small>{note}</small></div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
