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

  it("the Metaphor page says v0.2.0 has shipped", () => {
    const metaphor = text("projects/metaphor-refantazio.html");
    expect(metaphor).not.toContain("will be chapter 1 playable blind");
    expect(metaphor).toContain("v0.2.0, on 29 December 2026, speaks the game from a new game to the royal capital");
    expect(metaphor).not.toContain("57 of 108");
    expect(metaphor).not.toContain("pre-releases only");
    // v0.2.0 reaches the royal capital; chapter 1 is open until one start-to-finish run works by ear
    expect(metaphor).toContain("Chapter 1, played through by ear.");
  });

  it("the gpu-fleet page keeps the first stored result, and says what the $0 covers", () => {
    const gpu = text("projects/gpu-fleet.html");
    expect(gpu).toContain("only the first stored result is kept");
    expect(gpu).toContain("For these jobs, that makes “at least once” delivery enough.");
    expect(gpu).not.toMatch(/write the same file|lands in the same file/);
    expect(gpu).toContain("The $0 covers the GPU work: it runs on my own graphics card and on Colab units I bought in advance.");
    for (const file of ["index.html", "projects/gpu-fleet.html"]) expect(text(file)).not.toMatch(/\$0[- ](in )?compute/);
  });

  it("the satisfactory-dash page names the finder's limit and what the move cost", () => {
    const dash = text("projects/satisfactory-dash.html");
    expect(dash).toContain("the finder can’t see a slow miner yet. It counts miners as unlimited, so it may blame the belt instead.");
    expect(dash).not.toMatch(/mining node|root cause/);
    expect(dash).toContain("all 25 tables matched. The site was down for about 45 minutes, and no readings were taken in that time.");
  });

  it("the Umbrapen page doesn't guess where the rest of the delay goes", () => {
    const umbrapen = text("projects/umbrapen.html");
    expect(umbrapen).toContain("Those 12 ms begin at Safari’s own time stamp, not at the touch.");
    expect(umbrapen).not.toContain("most of the rest");
  });

  it("the Metaphor card on Home reads Released · v0.2.0", () => {
    const cards = page("index.html").querySelectorAll(".project-card");
    const card = cards.find((c) => c.querySelector("h3")?.text.includes("Metaphor"));
    expect(card?.querySelector(".status")?.text.trim()).toBe("Released · v0.2.0");
  });

  it("the drawing behind the Metaphor cover says released", () => {
    expect(readFileSync("scripts/covers/metaphor-refantazio.svg", "utf8")).toContain("CASE STUDY · RELEASED");
  });
});
