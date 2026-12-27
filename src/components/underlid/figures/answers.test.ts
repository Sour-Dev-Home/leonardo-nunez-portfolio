import { describe, expect, it } from "vitest";
import { ALPHA_SECONDS, PAGE_SECONDS } from "../wave";
import { ANSWERS, STAGES } from "./answers";

describe("underlid's exercise", () => {
  it("shows a Wake page: the steady rhythm fills more than half of the 30 seconds", () => {
    expect(ALPHA_SECONDS).toBeGreaterThan(PAGE_SECONDS / 2);
    expect(ANSWERS.Wake.title).toBe("Yes, Wake");
  });

  it("answers every stage, and only Wake with yes", () => {
    for (const stage of STAGES) {
      expect(ANSWERS[stage].say.length).toBeGreaterThan(20);
      expect(ANSWERS[stage].title.startsWith("Yes")).toBe(stage === "Wake");
    }
  });
});
