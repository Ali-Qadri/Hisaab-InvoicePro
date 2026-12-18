// The Terms and conditions text, shared by the /terms page and the signup form.
import { ContactList, PolicySection } from './PolicyPage';

export const TERMS_EFFECTIVE = '8 December 2026';

export const TERMS_SECTIONS: PolicySection[] = [
  {
    id: 'agreement',
    title: '1. Agreement and acceptance',
    body: (
      <>
        <p>These Terms and Conditions (“Terms”) govern access to and use of the Hisaab Pakistan website, applications, APIs and related services (collectively, the “Service”). The Service is offered by Hisaab Labs (“Hisaab Labs”, “we”, “us” or “our”).</p>
        <p>By creating an account, selecting a plan, clicking an acceptance control or using the Service, you agree to these Terms on behalf of yourself and, if applicable, the business you represent. If you do not have authority to bind that business, you must not accept these Terms on its behalf.</p>
      </>
    ),
  },
  {
    id: 'eligibility',
    title: '2. Eligibility and business accounts',
    body: (
      <>
        <p>The Service is intended for businesses and their authorized representatives. You must provide accurate registration and contact information, keep it updated and ensure that each user is authorized to access the account.</p>
        <p>You are responsible for activity under your account, protecting credentials, assigning appropriate roles and promptly notifying us of suspected unauthorized access.</p>
      </>
    ),
  },
  {
    id: 'service',
    title: '3. The Service',
    body: (
      <>
        <p>Hisaab may provide digital invoicing, customer and supplier records, product and inventory records, branch and user management, payment and expense records, accounting-related tools, reports, subscriptions and integrations.</p>
        <p>Features may be added, modified, limited or discontinued as the product evolves. Availability may depend on the selected plan, system configuration, jurisdiction, third-party services and technical readiness. Any service-level commitment must be expressly stated in a separate written agreement.</p>
      </>
    ),
  },
  {
    id: 'verification',
    title: '4. Account setup and verification',
    body: (
      <>
        <p>We may request information to verify an account, business identity, tax details, authorized users or eligibility for specific features. You agree to provide accurate information and cooperate with reasonable verification or security requests.</p>
        <p>We may restrict a feature or suspend an account where information is materially inaccurate, credentials appear compromised, use creates a security risk or we are required to do so by law.</p>
      </>
    ),
  },
  {
    id: 'fees',
    title: '5. Subscription, fees and payment',
    body: (
      <>
        <p>Paid features may require a subscription or usage-based fee. Applicable prices, billing cycles, taxes, limits and included features will be displayed in the order form, pricing page or written proposal at the time of purchase.</p>
        <p>Unless stated otherwise, subscriptions renew for the selected billing period until cancelled. You authorize the applicable payment method to be charged for fees due. You are responsible for applicable taxes, duties and bank/payment-provider charges.</p>
        <p>Fees are non-refundable except where required by law or expressly stated in a written refund policy or order form. We may change prices prospectively by giving reasonable notice. Any free trial or promotional offer may be subject to additional conditions.</p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: '6. Acceptable use',
    body: (
      <>
        <p>You must not: use the Service unlawfully; submit false or misleading tax or invoice information; infringe another person’s rights; upload malware; attempt unauthorized access; interfere with system integrity or availability; reverse engineer except where non-waivable law permits; resell or sublicense the Service without written permission; scrape or harvest data without authorization; or use the Service to transmit unlawful, fraudulent, abusive or harmful content.</p>
        <p>You must not use the Service to evade taxes, falsify invoices, conceal transactions or misrepresent regulatory approval or submission status.</p>
      </>
    ),
  },
  {
    id: 'customer-data',
    title: '7. Customer data and responsibility',
    body: (
      <>
        <p>“Customer Data” means information, documents and records that you or your users submit to or generate through the Service. As between you and Hisaab Labs, you retain your rights in Customer Data.</p>
        <p>You grant Hisaab Labs a limited, non-exclusive right to host, process, transmit, back up and display Customer Data only as reasonably necessary to provide, secure, support and improve the Service and as otherwise permitted by your instructions or applicable law.</p>
        <p>You are responsible for the accuracy, legality, completeness and retention of Customer Data; your tax and accounting decisions; permissions to upload third-party information; and maintaining copies of records required for your business.</p>
      </>
    ),
  },
  {
    id: 'tax',
    title: '8. Invoices, tax calculations and regulatory filings',
    body: (
      <>
        <p>Hisaab is a software tool. You remain responsible for determining the correct tax treatment, rates, exemptions, classifications, invoice particulars, filing deadlines and statutory obligations applicable to your business.</p>
        <p>Calculations, templates, reports, alerts and generated documents are provided as operational assistance and must be reviewed by your authorized personnel or professional advisers. You must verify all details before issuing, submitting or relying on an invoice or report.</p>
        <p>An integration option, authority logo, connector label or planned capability does not establish that Hisaab Labs or Hisaab is approved, certified, licensed, endorsed or connected by FBR, SRB, PRA, KPRA, BRA or any other authority. Live submission depends on confirmed onboarding, current specifications, credentials, permissions and successful technical verification.</p>
      </>
    ),
  },
  {
    id: 'third-party',
    title: '9. Third-party services',
    body: <p>The Service may interoperate with third-party hosting, payment, messaging, tax, identity, analytics or other services. Those services may be governed by separate terms and privacy notices. We are not responsible for third-party services outside our reasonable control, including their availability, decisions, data practices or changes.</p>,
  },
  {
    id: 'ip',
    title: '10. Intellectual property',
    body: (
      <>
        <p>The Service, software, designs, branding, documentation, interfaces and related materials are owned by or licensed to Hisaab Labs and are protected by applicable intellectual-property laws. These Terms grant you a limited, revocable, non-transferable right to use the Service during the subscription or permitted access period.</p>
        <p>You must not remove proprietary notices or use the Hisaab or Hisaab Labs names, logos or marks in a way that implies endorsement or affiliation without written permission.</p>
      </>
    ),
  },
  {
    id: 'confidentiality',
    title: '11. Confidentiality',
    body: <p>Each party may receive non-public business, technical or operational information from the other. The receiving party will use reasonable care to protect such information and use it only for the purpose for which it was disclosed. This obligation does not apply to information that is public without breach, already lawfully known, independently developed or lawfully received from another source.</p>,
  },
  {
    id: 'availability',
    title: '12. Availability, maintenance and support',
    body: (
      <>
        <p>We aim to keep the Service operational, but uninterrupted or error-free availability is not guaranteed unless a separate service-level agreement expressly provides otherwise. Maintenance, upgrades, security incidents, internet failures, third-party outages or events beyond our reasonable control may affect availability.</p>
        <p>Support channels, hours and response targets will be as published in the applicable plan or support agreement. Do not send passwords, payment card details or unnecessary sensitive data through ordinary support email.</p>
      </>
    ),
  },
  {
    id: 'termination',
    title: '13. Suspension and termination',
    body: (
      <>
        <p>You may stop using the Service and cancel a subscription according to the account or plan cancellation process. We may suspend or terminate access for non-payment, material breach, unlawful use, security threats, misuse, legal requirements or discontinuation of the Service, subject to applicable law and any required notice.</p>
        <p>On termination, your right to access the Service ends. We may provide a reasonable export window where technically available and legally permissible. Data may thereafter be deleted or retained in accordance with the <a href="/privacy">Privacy Policy</a>, backup cycle and legal obligations.</p>
      </>
    ),
  },
  {
    id: 'disclaimers',
    title: '14. Disclaimers',
    body: (
      <>
        <p>To the maximum extent permitted by law, the Service is provided on an “as available” and “as is” basis. We do not warrant that it will meet every business requirement, produce error-free tax outcomes, be continuously available, or ensure acceptance of any filing or document by a third party or authority.</p>
        <p>Nothing in these Terms excludes a warranty or liability that cannot lawfully be excluded. See also our <a href="/disclaimer">Disclaimer</a>.</p>
      </>
    ),
  },
  {
    id: 'liability',
    title: '15. Limitation of liability',
    body: (
      <>
        <p>To the maximum extent permitted by applicable law, Hisaab Labs will not be liable for indirect, incidental, special, punitive or consequential loss, loss of profits, loss of business opportunity, loss of goodwill, loss of anticipated savings, or loss arising from inaccurate Customer Data, customer configuration, third-party systems or the customer’s failure to meet tax or filing obligations.</p>
        <p>To the maximum extent permitted by law, Hisaab Labs’ aggregate liability arising out of or relating to the Service during the 12 months preceding the event giving rise to the claim will not exceed the fees actually paid by you for the Service during that period. This cap does not apply to liability that cannot lawfully be limited.</p>
      </>
    ),
  },
  {
    id: 'indemnity',
    title: '16. Indemnity',
    body: <p>You agree, to the extent permitted by law, to indemnify and hold Hisaab Labs and its personnel harmless from third-party claims, losses and reasonable costs arising from your unlawful use of the Service, breach of these Terms, infringement of third-party rights, or Customer Data and instructions you provide, except to the extent caused by Hisaab Labs’ own unlawful conduct or breach.</p>,
  },
  {
    id: 'changes',
    title: '17. Changes to the Service or Terms',
    body: <p>We may update the Service and these Terms to reflect product, security, operational or legal changes. Updated Terms will be posted on the website with a revised date. Where a change materially affects your rights or obligations, we will use reasonable efforts to provide notice. Continued use after the effective date constitutes acceptance to the extent permitted by law.</p>,
  },
  {
    id: 'law',
    title: '18. Governing law and disputes',
    body: <p>These Terms are intended to be governed by the laws of Pakistan. The parties will first attempt to resolve disputes through good-faith discussions. Subject to any mandatory jurisdiction or consumer protection requirements, courts of competent jurisdiction in Karachi, Pakistan may hear disputes arising from these Terms.</p>,
  },
  {
    id: 'general',
    title: '19. General',
    body: <p>If any provision is held unenforceable, the remaining provisions will continue in effect. A failure to enforce a provision is not a waiver. You may not assign these Terms without our prior written consent; we may assign them as part of a merger, reorganization or transfer of the relevant business. These Terms, together with any order form and applicable service-specific terms, form the agreement concerning the Service.</p>,
  },
  {
    id: 'contact',
    title: '20. Contact',
    body: (
      <ContactList rows={[
        ['Operator', 'Hisaab Labs'],
        ['Website', 'https://example.com'],
        ['General', 'info@example.com'],
        ['Support', 'support@example.com'],
        ['Legal notices', 'legal@example.com'],
      ]} />
    ),
  },
];
