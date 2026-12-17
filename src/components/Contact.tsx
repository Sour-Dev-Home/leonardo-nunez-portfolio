const LINKEDIN_URL = "https://www.linkedin.com/in/leonardo-nunez-708634248";

export function Contact() {
  return (
    <section id="contact" className="section page reveal">
      <div className="section-head">
        <p className="kicker">Say hello</p>
        <h2>Contact</h2>
      </div>
      <div>
      <p>Open to full-stack developer roles — reach out any of these ways.</p>
      <ul className="contact-list">
        <li>
          <a href="mailto:leonunez9821@gmail.com">leonunez9821@gmail.com</a>
        </li>
        <li>
          <a href="/resume/leonardo-nunez-resume.pdf">Résumé (PDF)</a>
        </li>
        <li>
          <a href="https://github.com/Sour-Dev-Home" target="_blank" rel="noreferrer">
            github.com/Sour-Dev-Home
          </a>
        </li>
        <li>
          <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </li>
      </ul>
      </div>
    </section>
  );
}
