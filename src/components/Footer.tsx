import { CONTACT, ROLES } from "../lib/contact";

// Rendered at build time (Shell.astro, no client directive), so the year is the build's year: read once here,
// not during render.
const YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="site-footer page">
      <p className="footer-reach">
        <span>{ROLES}</span>
        <span className="footer-links">
          <a href={CONTACT.mailto}>Email me</a>
          <span aria-hidden="true">·</span>
          <a href={CONTACT.resume}>Résumé (PDF)</a>
        </span>
      </p>
      <p>
        &copy; {YEAR} Leonardo Nunez ·{' '}
        <a href={CONTACT.source}>
          Source on GitHub
        </a>
      </p>
    </footer>
  );
}
