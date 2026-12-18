import '../site/site.css';
import { ContactList, PolicyPage } from '../site/PolicyPage';

export const metadata = {
  title: 'Privacy policy | Hisaab Pakistan',
  description: 'How Hisaab Labs, operator of Hisaab Pakistan, collects, uses, stores, discloses and protects information.',
};

const sections = [
  {
    id: 'introduction',
    title: '1. Introduction',
    body: (
      <>
        <p>This Privacy Policy explains how Hisaab Labs (“we”, “us” or “our”), as the operator of Hisaab Pakistan, collects, uses, stores, discloses and protects information when you visit <a href="https://example.com">https://example.com</a>, create an account, use the platform or communicate with us.</p>
        <p>By using the platform, you acknowledge that you have read this Policy. Where consent is required, we will seek it through an appropriate notice or action. If you do not agree with this Policy, do not use the platform.</p>
      </>
    ),
  },
  {
    id: 'roles',
    title: '2. Roles: account data and customer business data',
    body: (
      <>
        <p>Depending on the data and the service being used, the business customer may decide why and how personal information about its own customers, employees, suppliers or contacts is processed. In that situation, the business customer is generally responsible for the information it uploads and its instructions, while we provide hosting and software services to process that information on its behalf.</p>
        <p>We separately control information needed to create and administer accounts, provide support, secure the platform, manage subscriptions, communicate service notices and operate our business. The exact roles may depend on the facts, the contract and applicable law.</p>
      </>
    ),
  },
  {
    id: 'collect',
    title: '3. Information we may collect',
    body: (
      <ul>
        <li><strong>Account and contact information:</strong> name, business name, email address, telephone number, billing contact, login identifiers and account preferences.</li>
        <li><strong>Business and transaction information:</strong> business profile, tax identifiers supplied by the account holder, branch details, customer and supplier records, product/service data, invoice details, payment records, expenses, inventory and reports entered or generated through the platform.</li>
        <li><strong>Technical and usage information:</strong> IP address, browser and device information, log records, timestamps, authentication events, feature usage, diagnostics and security events.</li>
        <li><strong>Support and communications:</strong> messages, attachments, feedback, support requests and information you choose to provide.</li>
        <li><strong>Payment information:</strong> payment status, transaction references and billing metadata received from a payment provider. We do not intend to store full payment card credentials unless a specific payment flow expressly states otherwise; payment credentials should be handled by the relevant payment provider.</li>
      </ul>
    ),
  },
  {
    id: 'use',
    title: '4. How we use information',
    body: <p>We may use information to: create and administer accounts; provide invoicing and business-management features; maintain business records at the customer’s direction; generate reports; provide support; process subscriptions and payments; maintain platform security; detect fraud, abuse or unauthorized access; troubleshoot and improve the service; communicate service, billing, security and product notices; comply with legal obligations; and enforce our agreements.</p>,
  },
  {
    id: 'basis',
    title: '5. Legal basis, notices and user responsibilities',
    body: (
      <>
        <p>We process information for purposes connected with providing the service, performing our agreement, legitimate operational interests, compliance with applicable legal requirements and, where appropriate, consent.</p>
        <p>You must have the authority and a lawful basis to upload personal or business information about other people into Hisaab. You are responsible for providing any notices and obtaining any permissions required for your use of that information.</p>
      </>
    ),
  },
  {
    id: 'sharing',
    title: '6. Sharing and service providers',
    body: (
      <>
        <p>We may share information with hosting, infrastructure, backup, email, customer-support, analytics, payment, security and other service providers who help us operate the platform. Access should be limited to what is reasonably needed for their assigned services and subject to appropriate confidentiality and security arrangements.</p>
        <p>We may disclose information where required by law, valid legal process or a competent authority; to protect users, the public, our rights or the platform; or in connection with a business reorganization, merger or transfer, subject to appropriate safeguards.</p>
        <p>We do not sell customer invoice records or personal information as a data-broker product.</p>
      </>
    ),
  },
  {
    id: 'integrations',
    title: '7. Tax authority and third-party integrations',
    body: (
      <>
        <p>If an account holder enables an integration, relevant information may be transmitted to the selected tax authority, licensed integrator, payment provider or other third party as necessary for the requested function. The third party may process the information under its own legal terms and privacy notice.</p>
        <p>Before enabling any live tax submission, the account holder should review the relevant authority/provider terms, confirm the tax registration and credentials, and verify the data to be submitted. We will not describe a connection as live or approved unless that status has been verified.</p>
      </>
    ),
  },
  {
    id: 'international',
    title: '8. International processing',
    body: <p>Depending on hosting, backup and service-provider arrangements, information may be stored or processed in Pakistan or another country. Where information is processed outside Pakistan, we will seek to use appropriate contractual, technical and organizational safeguards, subject to applicable law and the actual providers selected.</p>,
  },
  {
    id: 'retention',
    title: '9. Data retention',
    body: (
      <>
        <p>We retain information for as long as reasonably necessary to provide the service, maintain account and transaction history, resolve disputes, enforce agreements, meet applicable legal/accounting requirements and protect the platform. Retention periods may differ by data type and customer configuration.</p>
        <p>When an account is closed, information may be deleted, anonymized or retained for a limited period where needed for backups, security, legal compliance, dispute resolution or recovery. Backup copies may remain until they are overwritten through the normal backup cycle.</p>
      </>
    ),
  },
  {
    id: 'security',
    title: '10. Security',
    body: (
      <>
        <p>We use reasonable administrative, technical and organizational safeguards designed to protect information against unauthorized access, loss, misuse, alteration or disclosure. Safeguards may include access controls, authentication, encryption in transit where supported, logging, backups and restricted operational access.</p>
        <p>No online service or storage system can be guaranteed to be completely secure. Customers must protect passwords, use appropriate access controls, keep user permissions current and promptly notify us of suspected account compromise.</p>
      </>
    ),
  },
  {
    id: 'choices',
    title: '11. Your choices and requests',
    body: (
      <>
        <p>You may update certain account information through the platform or contact us to request access, correction, export or deletion where available and legally permissible. Requests relating to information controlled by a business customer should generally be directed to that business customer first.</p>
        <p>We may need to verify identity and authority before acting. We may retain information where required or permitted by law, for security, or to establish or defend legal claims.</p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '12. Cookies and similar technologies',
    body: <p>Our website or platform may use essential cookies or similar technologies for login sessions, security, preferences and service functionality. If analytics or advertising technologies are introduced, this Policy and any applicable consent controls should be updated to describe them accurately. See our <a href="/cookies">cookie policy</a> for details.</p>,
  },
  {
    id: 'children',
    title: '13. Children',
    body: <p>Hisaab is a business software service and is not intended for children to create independent accounts. Business customers must ensure that any information about minors entered into the platform is necessary, authorized and handled in accordance with applicable requirements.</p>,
  },
  {
    id: 'changes',
    title: '14. Changes to this policy',
    body: <p>We may update this Policy when the service, our providers or applicable requirements change. The revised version will be posted on the website with an updated effective date. Material changes may also be communicated through the platform or by email where appropriate.</p>,
  },
  {
    id: 'contact',
    title: '15. Contact us',
    body: (
      <ContactList rows={[
        ['Privacy contact', 'privacy@example.com'],
        ['General contact', 'info@example.com'],
        ['Website', 'https://example.com'],
        ['Operator', 'Hisaab Labs'],
      ]} />
    ),
  },
  {
    id: 'pakistan',
    title: '16. Pakistan legal context',
    body: <p>This Policy is intended as a practical product privacy notice and is not a statement that a particular privacy statute applies or that the service is certified as compliant with every legal regime. Pakistan’s Prevention of Electronic Crimes Act, 2016, as amended, and other applicable laws may be relevant. The Ministry of IT and Telecommunication has published draft Personal Data Protection Bill material; a draft bill must not be described as enacted law.</p>,
  },
];

export default function Privacy() {
  return (
    <PolicyPage
      title="Privacy policy"
      subtitle="Hisaab Pakistan · Operated by Hisaab Labs"
      dateLabel="Effective"
      updated="8 December 2026"
      intro={<p className="lead">How we collect, use, store, share and protect information when you use Hisaab Pakistan.</p>}
      sections={sections}
    />
  );
}
