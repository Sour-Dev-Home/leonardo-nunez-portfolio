import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { page } from "./helpers";

const text = (file: string) => page(file).text.replace(/\s+/g, " ");

describe("stale facts", () => {
  it("About no longer says the author is currently deepening web development", () => {
    const about = text("about.html");
    expect(about).not.toContain("currently deepening");
    expect(about).toContain("Each one has tests, CI and its decisions written down.");
  });

  it("the gpu-fleet page has no 3 December status paragraph and no 80 ADRs", () => {
    const gpu = text("projects/gpu-fleet.html");
    expect(gpu).not.toContain("Where it stands on 3 December");
    expect(gpu).not.toContain("80 ADRs");
  });

  it("the Metaphor page says v0.1.1 has shipped", () => {
    const metaphor = text("projects/metaphor-refantazio.html");
    expect(metaphor).not.toContain("will be chapter 1 playable blind");
    expect(metaphor).toContain("v0.1.1, on 18 December 2026: with a screen reader, playable from a new game to the royal capital");
    expect(metaphor).not.toContain("57 of 108");
    expect(metaphor).not.toContain("pre-releases only");
    // v0.1.1 reaches the royal capital; chapter 1 is open until one start-to-finish run works by ear
    expect(metaphor).toContain("Chapter 1, playable blind to its end.");
  });

  it("the Metaphor card on Home reads Released · v0.1.1", () => {
    const cards = page("index.html").querySelectorAll(".project-card");
    const card = cards.find((c) => c.querySelector("h3")?.text.includes("Metaphor"));
    expect(card?.querySelector(".status")?.text.trim()).toBe("Released · v0.1.1");
  });

  it("the drawing behind the Metaphor cover says released", () => {
    expect(readFileSync("scripts/covers/metaphor-refantazio.svg", "utf8")).toContain("CASE STUDY · RELEASED");
  });
});
