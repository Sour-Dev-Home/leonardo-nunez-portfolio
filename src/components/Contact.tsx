import { CONTACT, REACH, ROLES } from "../lib/contact";

export function Contact() {
  return (
    <section id="contact" className="section page reveal">
      <div className="section-head">
        <h2>Contact</h2>
      </div>
      <div>
        <p className="contact-say">
          {ROLES} {REACH}
        </p>
        <p className="actions">
          <a className="btn" href={CONTACT.mailto}>
            Email me
          </a>
          <a href={CONTACT.resume}>Résumé (PDF)</a>
          <a href={CONTACT.linkedin}>LinkedIn</a>
          <a href={CONTACT.github}>GitHub</a>
        </p>
        {/* Plain text too: a mailto: button does nothing for a person with no mail program. */}
        <p className="contact-address">{CONTACT.email}</p>
      </div>
    </section>
  );
}
