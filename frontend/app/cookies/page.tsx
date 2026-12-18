import '../site/site.css';
import { Mail, PolicyPage } from '../site/PolicyPage';

export const metadata = {
  title: 'Cookie policy | Hisaab',
  description: 'Hisaab sets no cookies. What it keeps in your browser instead, and why.',
};

const sections = [
  {
    id: 'cookies',
    title: 'Cookies',
    body: (
      <>
        <p>Hisaab does not set cookies, on this website or in the app. There are no advertising, analytics or tracking cookies.</p>
        <p>On your first visit, a notice explains what we keep in your browser instead. Pressing Accept records that you have seen it, so it is not shown again.</p>
      </>
    ),
  },
  {
    id: 'storage',
    title: 'Browser storage',
    body: (
      <>
        <p>To keep you signed in, and to remember that you have seen the cookie notice, Hisaab stores a few items in your browser’s own storage. They are only read by Hisaab and are never used to track you.</p>
        <div className="mk-table-wrap" tabIndex={0} role="region" aria-label="Items stored in your browser">
        <table className="mk-table">
          <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Why</th><th scope="col">How long</th></tr></thead>
          <tbody>
            <tr><td><code>hisaab_token</code></td><td>Local storage</td><td>Your sign-in session</td><td>Until you sign out; the server stops accepting it after 7 days</td></tr>
            <tr><td><code>hisaab_user</code></td><td>Local storage</td><td>Your name and business, shown in the app header</td><td>Until you sign out</td></tr>
            <tr><td><code>hisaab_cookie_notice</code></td><td>Local storage</td><td>Remembers that you pressed Accept on the cookie notice, and when</td><td>Until you clear site data for this website</td></tr>
            <tr><td><code>hisaab_issue_error</code></td><td>Session storage</td><td>Carries an error message to the next page after an invoice fails to issue</td><td>Removed once shown, or when the tab closes</td></tr>
          </tbody>
        </table></div>
        <p>These items are strictly necessary for the website and app to work. If you clear them, you are signed out and the cookie notice appears again.</p>
      </>
    ),
  },
  {
    id: 'others',
    title: 'Other services',
    body: (
      <>
        <p>Our fonts are served from our own site. The photographs on our homepage load from Wikimedia Commons, which receives your IP address as part of the request, like any website you visit; see the <a href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy">Wikimedia privacy policy</a>.</p>
        <p>FBR Digital Invoicing is reached by our server, not by your browser, so FBR and PRAL place nothing in your browser.</p>
      </>
    ),
  },
  {
    id: 'control',
    title: 'Clearing it',
    body: <p>Signing out removes your sign-in items. To remove everything, including the record that you pressed Accept, clear site data for this website in your browser’s settings.</p>,
  },
  {
    id: 'changes',
    title: 'Changes',
    body: <p>If we ever add cookies, we will update this page first and ask for your consent where it is needed. Questions about this policy: <Mail to="privacy@example.com" />. Help with the app: <Mail to="support@example.com" />.</p>,
  },
];

export default function Cookies() {
  return (
    <PolicyPage
      title="Cookie policy"
      updated="8 December 2026"
      intro={<p className="lead">Hisaab sets no cookies. This page lists what the app keeps in your browser instead, and why.</p>}
      sections={sections}
    />
  );
}
