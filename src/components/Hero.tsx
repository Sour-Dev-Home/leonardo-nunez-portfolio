import { CONTACT } from "../lib/contact";

// The home page's first screen: who, the one-sentence claim, the one filled button.
// `hero-home` keeps the page-title heroes on /about, /kit and 404 on their own layout.
export function Hero() {
  return (
    <section id="top" className="hero hero-home page reveal">
      <div className="hero-id">
        {/* Above the fold, so no lazy loading; width/height reserve its 4:5 box. */}
        <img
          className="hero-portrait"
          src="/images/portrait.webp"
          alt="Portrait of Leonardo Nunez, smiling, in glasses"
          width={720}
          height={900}
          fetchPriority="high"
        />
        <div className="hero-idtext">
          <p className="label">Full-stack, backend, platform and AI tooling</p>
          <h1>Leonardo Nunez</h1>
        </div>
      </div>
      <div className="hero-say">
        <p className="hero-lede">
          I build software with <b>AI coding agents</b> and <b>run it in production.</b>
        </p>
        <p className="hero-more">
          I set the design and write the decisions down, and nothing merges until its tests and required checks pass.
          So far: a game-server dashboard on AWS with a public demo, a GPU job broker on Google Cloud, and a mod that
          makes a game playable with a screen reader, from a new game through the first boss.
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
