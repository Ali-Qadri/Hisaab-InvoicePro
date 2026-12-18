'use client';

import { useEffect, useState } from 'react';

// Shown once, until the visitor presses Accept. Hisaab sets no cookies (see /cookies), so the
// notice says what the site does keep in the browser; the answer is remembered in local storage.
const KEY = 'hisaab_cookie_notice';

export function CookieNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      /* storage blocked: say nothing rather than ask on every page */
    }
  }, []);

  if (!show) return null;

  function accept() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ accepted: true, at: new Date().toISOString() }));
    } catch {
      /* storage blocked: close for this page view */
    }
    setShow(false);
  }

  return (
    <section className="cookieNotice" role="region" aria-label="Cookie notice">
      <div>
        <p className="cookieTitle">Cookies and storage</p>
        <p>
          We set no tracking or advertising cookies. We only keep what signs you in, and this choice, in your browser.{' '}
          <a href="/cookies">Cookie policy</a>
        </p>
      </div>
      <button type="button" className="cookieAccept" onClick={accept}>Accept</button>
    </section>
  );
}
