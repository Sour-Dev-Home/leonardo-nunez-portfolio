import { describe, expect, it } from "vitest";
import { framesOf } from "../../../design/figure/storyboard";
import { headingFor } from "./pipeline";
import { pipelineStoryboard as board } from "./pipeline.storyboard";

describe("pipeline storyboard", () => {
  for (const beat of board.beats) {
    it(`the model reaches "${beat.id}" at ${beat.at} s`, () => {
      expect(beat.holds(board.replay(beat.at, board.inputs))).toBe(true);
    });
  }

  it("shows, at every beat, the heading the figure gives that station", () => {
    for (const b of board.beats) expect(b.caption).toBe(headingFor(board.replay(b.at, board.inputs).station));
  });

  it("has a motion spec into every beat after the first, and an instant cut under reduced motion", () => {
    expect(board.beats[0].enter).toBeUndefined();
    for (const b of board.beats.slice(1)) expect(b.enter?.reduced).toBe("instant");
  });

  it("no longer teaches that the step that writes the words is unbuilt", () => {
    for (const b of board.beats) expect(b.teaches).not.toMatch(/not built|unbuilt/i);
  });

  it("lists its stills in time order", () => {
    expect(framesOf(board).map((f) => f.name)).toEqual(["01-footage", "02-borders", "03-bible", "04-pass2", "05-in-game"]);
  });
});
