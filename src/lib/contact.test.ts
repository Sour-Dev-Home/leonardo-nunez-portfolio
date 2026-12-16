import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTACT, ROLES, REACH } from "./contact";

describe("CONTACT", () => {
  it("holds an address, and the mailto link is built from it", () => {
    expect(CONTACT.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    expect(CONTACT.mailto).toBe(`mailto:${CONTACT.email}`);
  });

  it("holds https links and the public résumé path", () => {
    for (const url of [CONTACT.linkedin, CONTACT.github, CONTACT.source]) {
      expect(url).toMatch(/^https:\/\//);
    }
    expect(CONTACT.resume).toMatch(/^\/resume\/.+\.pdf$/);
  });

  it("has the two approved sentences", () => {
    expect(ROLES).toBe("Open to full-stack, backend, platform and AI tooling roles.");
    expect(REACH).toBe("Email is the fastest way to reach me.");
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(ts|tsx|astro|mdx?|css|json)$/.test(e.name))
    .map((e) => join(e.parentPath, e.name).replace(/\\/g, "/"));
}

describe("one source for contact links", () => {
  const files = sourceFiles(join(process.cwd(), "src")).filter((f) => !f.endsWith("src/lib/contact.test.ts"));
  const only = (pattern: RegExp) =>
    files.filter((f) => pattern.test(readFileSync(f, "utf-8"))).map((f) => f.slice(f.indexOf("src/")));

  it("types a mailto address only in src/lib/contact.ts", () => {
    expect(only(/mailto:[^\s"'`$]+@/)).toEqual([]);
    expect(only(/[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.(com|dev|net|org)/)).toEqual(["src/lib/contact.ts"]);
  });

  it("types the LinkedIn address only in src/lib/contact.ts", () => {
    expect(only(/linkedin\.com\/in\//)).toEqual(["src/lib/contact.ts"]);
  });
});
