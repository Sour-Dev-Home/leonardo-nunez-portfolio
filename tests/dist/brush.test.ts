import { describe, expect, it } from "vitest";
import { distFileExists, metaContent, page } from "./helpers";

describe("brush page", () => {
  const doc = page("brush.html");

  it("has its own title and description", () => {
    expect(doc.querySelector("title")?.text).toBe("Bristle Brush | Leonardo Nunez");
    expect(metaContent(doc, 'meta[name="description"]')?.length).toBeLessThanOrEqual(125);
  });

  it("is linked from More projects", () => {
    const link = page("index.html").querySelectorAll("#more a").find((a) => a.text === "Bristle Brush");
    expect(link?.getAttribute("href")).toBe("/brush");
  });

  it("names every control", () => {
    for (const input of doc.querySelectorAll("main input").filter((i) => i.getAttribute("type") !== "file")) {
      const words = input.getAttribute("aria-label") ?? input.closest("label")?.text.trim();
      expect(words, input.toString()).toBeTruthy();
    }
  });

  it("ships the picture of each kind of paint", () => {
    const pictures = doc.querySelectorAll(".bb-kinds img").map((i) => i.getAttribute("src")!.slice(1));
    expect(pictures).toHaveLength(3);
    for (const file of pictures) expect(distFileExists(file), file).toBe(true);
  });

  it("says so when there is no JavaScript", () => {
    expect(doc.querySelector("noscript")?.text).toContain("needs JavaScript");
  });
});
