// @vitest-environment node
import { describe, expect, it } from "vitest";
import { framesOf, type Storyboard } from "../../../design/figure/storyboard";
import { umbrapenStoryboards } from "./umbrapen.storyboard";

const boards = umbrapenStoryboards as unknown as Storyboard<unknown>[];

describe("umbrapen storyboards", () => {
  it("covers the four figures", () => {
    expect(boards.map((b) => b.figure)).toEqual(["delay", "pencil", "pairing", "silence"]);
  });
  it("has 3 to 6 beats each, in order, and every beat holds against the model", () => {
    for (const board of boards) {
      expect(board.beats.length, board.figure).toBeGreaterThanOrEqual(3);
      expect(board.beats.length, board.figure).toBeLessThanOrEqual(6);
      framesOf(board);
      for (const beat of board.beats) expect(beat.holds(board.replay(beat.at, board.inputs)), `${board.figure}: ${beat.id}`).toBe(true);
      for (const beat of board.beats.slice(1)) expect(beat.enter, `${board.figure}: ${beat.id}`).toBeDefined();
    }
  });
});
