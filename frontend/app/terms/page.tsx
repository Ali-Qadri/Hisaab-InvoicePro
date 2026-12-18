import '../site/site.css';
import { PolicyPage } from '../site/PolicyPage';
import { TERMS_EFFECTIVE, TERMS_SECTIONS } from '../site/terms';

export const metadata = {
  title: 'Terms and conditions | Hisaab Pakistan',
  description: 'The terms that govern access to and use of Hisaab Pakistan, offered by Hisaab Labs.',
};

export default function Terms() {
  return (
    <PolicyPage
      title="Terms and conditions"
      subtitle="Hisaab Pakistan · Software service agreement"
      dateLabel="Effective"
      updated={TERMS_EFFECTIVE}
      intro={<p className="lead">The agreement between you and Hisaab Labs for using Hisaab Pakistan.</p>}
      sections={TERMS_SECTIONS}
    />
  );
}
