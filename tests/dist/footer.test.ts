import { describe, it, expect } from "vitest";
import { CONTACT, ROLES } from "../../src/lib/contact";
import { builtPages, page } from "./helpers";

describe("Contact section on Home", () => {
  it("says the roles and the fastest way, and still shows the address as text", () => {
    const section = page("index.html").querySelector("#contact");
    expect(section!.querySelector(".contact-say")!.text.replace(/\s+/g, " ")).toBe(
      "Open to full-stack, backend, platform and AI tooling roles. Email is the fastest way to reach me.",
    );
    // The button says "Email me"; the address itself is plain text under it, to select and copy.
    const mail = section!.querySelectorAll("a").find((a) => a.getAttribute("href") === CONTACT.mailto);
    expect(mail?.text.trim()).toBe("Email me");
    expect(section!.querySelector(".contact-address")?.text.trim()).toBe(CONTACT.email);
  });
});

describe("footer on every page", () => {
  const pages = builtPages();

  it("finds pages to check", () => {
    expect(pages.length).toBeGreaterThan(5);
  });

  it.each(pages)("%s ends with the roles line, Email me and the résumé", (file) => {
    const footer = page(file).querySelector("footer");
    expect(footer, "footer").not.toBeNull();
    expect(footer!.text).toContain("Open to full-stack, backend, platform and AI tooling roles.");
    expect(footer!.text).toContain(ROLES);
    const links = footer!.querySelectorAll("a");
    const mail = links.find((a) => a.getAttribute("href") === CONTACT.mailto);
    expect(mail?.text.trim()).toBe("Email me");
    const resume = links.find((a) => a.getAttribute("href") === CONTACT.resume);
    expect(resume?.text.trim()).toBe("Résumé (PDF)");
    expect(links.some((a) => a.getAttribute("href") === CONTACT.source)).toBe(true);
    expect(footer!.text).toContain("Source on GitHub");
  });
});
