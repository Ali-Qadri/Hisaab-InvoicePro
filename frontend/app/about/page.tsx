import '../site/site.css';
import { ContactList, PolicyPage } from '../site/PolicyPage';

export const metadata = {
  title: 'About us | Hisaab Pakistan',
  description: 'Hisaab Pakistan is a digital invoicing and business management product from Hisaab Labs.',
};

const sections = [
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <>
        <p>Hisaab Pakistan is a digital invoicing and business management software product developed and offered by Hisaab Labs. It is designed to help businesses organize day-to-day invoicing and selected operational workflows through a centralized online platform.</p>
        <p>Hisaab Labs develops technology solutions for businesses and institutions. Hisaab Pakistan is part of its product portfolio, with a focus on practical business digitization, workflow visibility and scalable software services.</p>
      </>
    ),
  },
  {
    id: 'product',
    title: 'Our product',
    body: (
      <>
        <p>Hisaab Pakistan is intended to bring key business activities together in one platform. Depending on the subscription, configuration and features made available to an account, these may include:</p>
        <ul>
          <li>Digital invoice creation and management</li>
          <li>Customer and supplier records</li>
          <li>Products, services and inventory records</li>
          <li>Branch and user management</li>
          <li>Payment, expense and accounting-related records</li>
          <li>Sales, tax and operational reports</li>
          <li>Integration capabilities for supported third-party services and tax systems</li>
        </ul>
        <p>Feature availability may vary by plan, account configuration, jurisdiction, technical readiness and third-party provider requirements.</p>
      </>
    ),
  },
  {
    id: 'approach',
    title: 'Our approach',
    body: (
      <>
        <p>We aim to provide a clear, dependable and user-friendly platform that helps businesses reduce manual administration, improve record organization and gain better visibility into their operations.</p>
        <p>We continue to develop the platform based on product priorities, user feedback, security considerations and applicable technical requirements.</p>
      </>
    ),
  },
  {
    id: 'tax',
    title: 'Tax and regulatory integrations',
    body: (
      <>
        <p>Hisaab may provide tools or integration pathways relating to tax authorities and authorized service providers in Pakistan. The availability of a connector, integration screen or planned feature does not by itself mean that Hisaab is approved, certified, licensed or officially connected by a tax authority.</p>
        <p>Any authority-specific submission feature will be made available only when the relevant technical specifications, credentials, onboarding, approvals and operational checks have been completed. Users remain responsible for confirming their own tax registration, obligations and filing requirements.</p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <ContactList rows={[
        ['Website', 'https://example.com'],
        ['General enquiries', 'info@example.com'],
        ['Product support', 'support@example.com'],
        ['Privacy enquiries', 'privacy@example.com'],
      ]} />
    ),
  },
];

export default function About() {
  return (
    <PolicyPage
      title="About us"
      subtitle="Hisaab Pakistan · A product of Hisaab Labs"
      dateLabel="Effective"
      updated="8 December 2026"
      intro={<p className="lead">The company and the thinking behind Hisaab Pakistan.</p>}
      sections={sections}
    />
  );
}
