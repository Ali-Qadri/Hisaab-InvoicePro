import '../site/site.css';
import { ContactList, PolicyPage } from '../site/PolicyPage';

export const metadata = {
  title: 'Disclaimer | Hisaab Pakistan',
  description: 'Important product, tax and service notices for Hisaab Pakistan.',
};

const sections = [
  {
    id: 'general',
    title: '1. General software disclaimer',
    body: (
      <>
        <p>Hisaab Pakistan is a business software platform developed and operated by Hisaab Labs. The information, tools, templates, calculations, reports and features made available through the platform are provided for general business administration and record-management purposes.</p>
        <p>Use of the platform does not replace professional accounting, tax, legal, financial or other specialist advice. You should consult a qualified professional regarding your specific circumstances.</p>
      </>
    ),
  },
  {
    id: 'tax',
    title: '2. Tax and regulatory disclaimer',
    body: (
      <>
        <p>Hisaab does not determine your legal tax status and does not guarantee that a generated invoice, calculation, report or filing will satisfy every requirement applicable to your business.</p>
        <p>Tax rules, rates, formats, exemptions, deadlines and authority requirements may change. You are responsible for verifying current requirements, reviewing all data before submission and maintaining supporting records.</p>
        <p>Unless expressly confirmed in writing and technically enabled for your account, Hisaab must not be assumed to submit returns, invoices or other information to FBR, SRB, PRA, KPRA, BRA or any other authority.</p>
      </>
    ),
  },
  {
    id: 'affiliation',
    title: '3. No government affiliation or endorsement',
    body: (
      <>
        <p>Hisaab Pakistan and Hisaab Labs are independent software/service providers. Unless a specific written authorization or official listing is verified and expressly disclosed, no government department, revenue authority, regulator or tax authority should be understood to sponsor, endorse, certify, approve or guarantee the product.</p>
        <p>References to tax authorities, logos, names, technical standards or integration pathways are for identification and compatibility discussion only and must not be interpreted as proof of approval or a live connection.</p>
      </>
    ),
  },
  {
    id: 'accuracy',
    title: '4. Estimates, reports and data accuracy',
    body: (
      <>
        <p>Reports and dashboards are generated from information entered, imported, configured or received from connected systems. Incorrect, incomplete, delayed or duplicated source data may result in inaccurate output.</p>
        <p>You must review invoice details, customer and supplier records, tax rates, totals, reconciliation results and exported reports before relying on them. You are responsible for retaining original records and evidence required by law.</p>
      </>
    ),
  },
  {
    id: 'third-party',
    title: '5. Third-party services and availability',
    body: (
      <>
        <p>Certain features may rely on internet connectivity, hosting providers, payment gateways, messaging services, tax integrators or other third parties. Hisaab Labs does not control all third-party systems and cannot guarantee their uptime, response time, data accuracy, approval decisions or continued availability.</p>
        <p>Service availability may be affected by maintenance, upgrades, outages, cyber incidents, force majeure events or circumstances outside reasonable control.</p>
      </>
    ),
  },
  {
    id: 'limitation',
    title: '6. Limitation and updates',
    body: (
      <>
        <p>To the maximum extent permitted by law, Hisaab Labs disclaims liability for losses arising from reliance on unverified information, customer-entered data, tax or accounting decisions, third-party system behaviour or failure to meet statutory deadlines. This disclaimer does not exclude liability that cannot lawfully be excluded.</p>
        <p>This Disclaimer may be updated as the product, integrations and applicable requirements change. The current version will be published at the website.</p>
      </>
    ),
  },
  {
    id: 'contact',
    title: '7. Contact',
    body: (
      <ContactList rows={[
        ['Website', 'https://example.com'],
        ['General enquiries', 'info@example.com'],
        ['Support', 'support@example.com'],
        ['Legal notices', 'legal@example.com'],
      ]} />
    ),
  },
];

export default function Disclaimer() {
  return (
    <PolicyPage
      title="Disclaimer"
      subtitle="Hisaab Pakistan · Important product, tax and service notices"
      dateLabel="Effective"
      updated="8 December 2026"
      intro={<p className="lead">What Hisaab does and doesn’t do for your tax and records, and where responsibility sits.</p>}
      sections={sections}
    />
  );
}
