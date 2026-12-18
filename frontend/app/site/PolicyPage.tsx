import { Motion } from './Motion';
import { SiteFooter, SiteNav } from './SiteChrome';

export type PolicySection = { id: string; title: string; body: React.ReactNode };

/** A long policy document: title, last-updated line, a contents list and the sections. */
export function PolicyPage({ title, updated, intro, sections, subtitle, dateLabel = 'Last updated' }: { title: string; updated: string; intro: React.ReactNode; sections: PolicySection[]; subtitle?: string; dateLabel?: string }) {
  return (
    <div className="mk">
      <SiteNav />
      <Motion />
      <main className="mk-doc">
        <div className="container">
          <header className="mk-doc-head">
            <h1>{title}</h1>
            {subtitle && <p className="mk-doc-sub">{subtitle}</p>}
            <p>{dateLabel} {updated}</p>
          </header>
          <div className="mk-doc-body">
            <nav className="mk-toc" aria-label="On this page">
              {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
            </nav>
            <article className="mk-prose">
              {intro}
              {sections.map((s) => (
                <section key={s.id} className="mk-doc-section">
                  <h2 id={s.id}>{s.title}</h2>
                  {s.body}
                </section>
              ))}
            </article>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/** Text the business must fill in before publishing. */
export function Fill({ children }: { children: React.ReactNode }) {
  return <span className="mk-fill">[{children}]</span>;
}

/** An email address as a mailto link. */
export function Mail({ to }: { to: string }) {
  return <a href={`mailto:${to}`}>{to}</a>;
}

/** The contact block that closes each legal page. */
export function ContactList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="mk-contact">
      {rows.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v.includes('@') ? <Mail to={v} /> : v.startsWith('http') ? <a href={v}>{v.replace('https://', '')}</a> : v}</dd></div>
      ))}
    </dl>
  );
}
