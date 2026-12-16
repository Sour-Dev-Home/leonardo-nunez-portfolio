import { CONTACT, REACH, ROLES } from "../lib/contact";

export function Contact() {
  return (
    <section id="contact" className="section page reveal">
      <div className="section-head">
        <p className="kicker">Say hello</p>
        <h2>Contact</h2>
      </div>
      <div>
      <p>
        {ROLES} {REACH}
      </p>
      <ul className="contact-list">
        <li>
          <a href={CONTACT.mailto}>{CONTACT.email}</a>
        </li>
        <li>
          <a href={CONTACT.resume}>Résumé (PDF)</a>
        </li>
        <li>
          <a href={CONTACT.github} target="_blank" rel="noreferrer">
            github.com/Sour-Dev-Home
          </a>
        </li>
        <li>
          <a href={CONTACT.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </li>
      </ul>
      </div>
    </section>
  );
}
