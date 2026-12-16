export function About() {
  return (
    <section id="background" className="section page reveal">
      <div className="section-head">
        <p className="kicker">Background</p>
        <h2>Where I come from</h2>
      </div>
      <div className="about-content">
        <p>
          I graduated from Rice University with a BS in Electrical &amp;
          Computer Engineering and a BA in Computer Science. My background is in
          embedded systems and hardware — microcontrollers, PCB design,
          real-time control — and I bring that same systems-level thinking to
          software: build it so it's reliable, secure, and verifiable, not just
          working on the happy path.
        </p>
        <p>
          Recent work includes integrating real-time embedded control and
          cloud-hosted classification for a pediatric assistive-robotics
          project, and running a self-hosted homelab (Proxmox, Docker, automated
          backups, network monitoring) as a long-running side project.
        </p>
        <p>
          My recent work is full-stack and infrastructure: a React and
          TypeScript dashboard with an Express backend on AWS, a FastAPI job
          broker on Google Cloud Run with PostgreSQL and Terraform, and a C#
          mod for blind players. Each one has tests, CI and its decisions
          written down.
        </p>
      </div>
    </section>
  );
}
