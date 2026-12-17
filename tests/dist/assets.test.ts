import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { builtPages, distFileExists, metaContent, page } from "./helpers";

describe("the résumé", () => {
  it("ships the one reviewed résumé", () => {
    const file = "resume/leonardo-nunez-resume.pdf";
    expect(distFileExists(file)).toBe(true);
    const path = join(process.cwd(), "dist", file);
    expect(statSync(path).size).toBeLessThan(300_000);
    // A new résumé must be checked by the owner for a phone number and a street
    // address before this hash changes.
    expect(createHash("sha256").update(readFileSync(path)).digest("hex")).toBe(
      "9a2e833aeb76ba4d7ae8bfc9e54030f15b6bca81519c4fec36f5b7456cf3821a",
    );
  });
});

describe("shared assets", () => {
  it("includes the default link-preview image every page without its own falls back to", () => {
    expect(distFileExists("og/default.png")).toBe(true);
  });

  it("gives every page a link-preview image that exists in the build", () => {
    const pages = builtPages();
    expect(pages.length).toBeGreaterThan(0);
    for (const file of pages) {
      const image = metaContent(page(file), 'meta[property="og:image"]');
      expect(image, file).toBeDefined();
      expect(distFileExists(new URL(image!).pathname.slice(1)), `${file} -> ${image}`).toBe(true);
    }
  });

  it("keeps every page's description short enough that search and previews don't cut it", () => {
    for (const file of builtPages()) {
      const doc = page(file);
      for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
        const content = metaContent(doc, selector) ?? "";
        expect(content.length, `${file} ${selector}`).toBeGreaterThan(0);
        expect(content.length, `${file} ${selector}`).toBeLessThanOrEqual(125);
      }
    }
  });
});
