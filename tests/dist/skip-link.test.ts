import { describe, it, expect } from "vitest";
import { builtPages, page } from "./helpers";

describe("skip link", () => {
  for (const file of builtPages()) {
    it(`${file}: the first link is "Skip to content", and there is one main#content`, () => {
      const doc = page(file);
      const first = doc.querySelector("body a");
      expect(first?.getAttribute("href")).toBe("#content");
      expect(first?.text.trim()).toBe("Skip to content");
      expect(doc.querySelectorAll("main#content")).toHaveLength(1);
      expect(doc.querySelector("main#content")?.getAttribute("tabindex")).toBe("-1");
    });
  }
});
