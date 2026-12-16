// The one source file that may hold the contact address (CLAUDE.md rule 3). Everything else imports it.
const EMAIL = "leonunez9821@gmail.com";

export const CONTACT = {
  email: EMAIL,
  mailto: `mailto:${EMAIL}`,
  linkedin: "https://www.linkedin.com/in/leonardo-nunez-708634248",
  github: "https://github.com/Sour-Dev-Home",
  resume: "/resume/leonardo-nunez-resume.pdf",
  source: "https://github.com/Sour-Dev-Home/leonardo-nunez-portfolio",
} as const;

export const ROLES = "Open to full-stack, backend, platform and AI tooling roles.";
export const REACH = "Email is the fastest way to reach me.";
