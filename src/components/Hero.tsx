import { CONTACT } from "../lib/contact";

// The home page's first screen, portrait first: the headshot, larger, beside the headline, one line under it and the
// one filled button. `hero-home` keeps the page-title heroes on /about, /kit and 404 on their own layout.
export function Hero() {
  return (
    <section id="top" className="hero hero-home page reveal">
      {/* Above the fold, so no lazy loading; width/height reserve its 4:5 box. */}
      <img
        className="hero-portrait"
        src="/images/portrait.webp"
        alt="Portrait of Leonardo Nunez, smiling, in glasses"
        width={720}
        height={900}
        fetchPriority="high"
      />
      <div className="hero-say">
        <p className="label">Leonardo Nunez · Full-stack, backend, platform and AI tooling</p>
        <h1 className="hero-lede">
          Software in production, <b>with every decision written down.</b>
        </h1>
        <p className="hero-more">
          I design the system, AI coding agents help build it, and nothing merges until the tests pass.
        </p>
        <p className="actions">
          <a className="btn" href={CONTACT.mailto}>
            Email me
          </a>
          <a href={CONTACT.resume}>Résumé (PDF)</a>
          <a href="#work">See the work ↓</a>
        </p>
      </div>
    </section>
  );
}
