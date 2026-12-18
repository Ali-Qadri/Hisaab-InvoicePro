// Marketing nav and footer, shared by the homepage and the policy pages.
// Links into the app are plain <a> so the app loads with only its own styles.

import { AccountLinks } from './AccountLinks';

export const PHOTOS = [
  {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Shopping_in_the_spotlight_%28Cairo%29.jpg',
    file: 'Shopping_in_the_spotlight_%28Cairo%29.jpg',
    w: 4060, h: 2856, pos: '45% 40%',
    alt: 'Shoppers at a fabric stall in a market hall, lit by a shaft of sunlight',
    caption: 'Textile and fabric traders',
    author: 'Frank Schulenburg', page: 'https://commons.wikimedia.org/wiki/File:Shopping_in_the_spotlight_(Cairo).jpg', license: 'CC BY-SA 3.0',
  },
  {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Puesto_de_frutos_en_el_Zoco_--_2014_--_Marrakech%2C_Marruecos.jpg',
    file: 'Puesto_de_frutos_en_el_Zoco_--_2014_--_Marrakech%2C_Marruecos.jpg',
    w: 2100, h: 1391, pos: '50% 50%',
    alt: 'A trader leaning over his stall of spices and dried fruit',
    caption: 'Food and dry goods wholesalers',
    author: 'J. Ligero Loarte', page: 'https://commons.wikimedia.org/wiki/File:Puesto_de_frutos_en_el_Zoco_--_2014_--_Marrakech,_Marruecos.jpg', license: 'CC BY-SA 3.0',
  },
  {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Assistant_Pharmacist.jpg',
    file: 'Assistant_Pharmacist.jpg',
    w: 4825, h: 3228, pos: '45% 50%',
    alt: 'A pharmacist preparing medicine at a dispensary bench',
    caption: 'Pharmacy and medical distributors',
    author: 'M Joko Apriyo Putro', page: 'https://commons.wikimedia.org/wiki/File:Assistant_Pharmacist.jpg', license: 'CC BY-SA 4.0',
  },
  {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Zimmermann_nagelt_Verschalung-20160531-RM-110839.jpg',
    file: 'Zimmermann_nagelt_Verschalung-20160531-RM-110839.jpg',
    w: 4574, h: 3430, pos: '50% 45%',
    alt: 'A builder in a hard hat nailing timber formwork on site',
    caption: 'Building and construction suppliers',
    author: 'Reinhold Möller Ermell', page: 'https://commons.wikimedia.org/wiki/File:Zimmermann_nagelt_Verschalung-20160531-RM-110839.jpg', license: 'CC BY-SA 4.0',
  },
];

export function SiteNav() {
  return (
    <header className="mk-nav">
      <div className="container">
        <div className="mk-nav-row">
        <a className="mk-logo" href="/" aria-label="Hisaab home">
          <img src="/brand/logo-on-light.png" alt="Hisaab" width="490" height="146" />
        </a>
        <nav aria-label="Main" className="mk-nav-links">
          <a className="mk-nav-link mk-hide-s" href="/#fbr">FBR reporting</a>
          <a className="mk-nav-link mk-hide-s" href="/#workspace">Features</a>
          <a className="mk-nav-link mk-hide-s" href="/about">About</a>
          <AccountLinks className="mk-btn mk-btn-s">
            <a className="mk-nav-link" href="/login">Log in</a>
            <a className="mk-btn mk-btn-s" href="/signup">Create account</a>
          </AccountLinks>
        </nav>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mk-foot">
      <div className="container mk-foot-grid">
        <div className="mk-foot-mast">
          <p className="mk-foot-line">Invoicing and FBR Digital Invoicing for sales tax registered businesses in Pakistan.</p>
          <img src="/brand/logo-on-dark.png" alt="Hisaab" width="490" height="146" />
        </div>
        <nav aria-label="Footer" className="mk-foot-links">
          <a href="/about">About us</a>
          <a href="/signup">Create account</a>
          <a href="/login">Log in</a>
          <a href="/terms">Terms and conditions</a>
          <a href="/privacy">Privacy policy</a>
          <a href="/cookies">Cookie policy</a>
          <a href="/disclaimer">Disclaimer</a>
        </nav>
        <div className="mk-foot-small">
          <p>Hisaab is independent software. It is not affiliated with or endorsed by the Federal Board of Revenue or PRAL.</p>
          <p>© 2026 Hisaab Labs. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

/** The licence credit for the library photographs, shown beside them (CC BY and CC BY-SA require it). */
export function PhotoCredits() {
  return (
    <p className="mk-credits" data-credits>
      Photographs:{' '}
      {PHOTOS.map((p, i) => (
        <span key={p.file}>
          <a href={p.page}>{p.author}</a> ({p.license}){i < PHOTOS.length - 1 ? ', ' : ''}
        </span>
      ))}
      , via Wikimedia Commons.
    </p>
  );
}

export function photoSrcSet(src: string, file: string) {
  return [960, 1280, 1920].map((w) => `${src}/${w}px-${file} ${w}w`).join(', ');
}
