// @vitest-environment node
import { describe, expect, it } from "vitest";
import { glide, GLIDE_MS, GROUND, LINK_STATES, linkView, pencilArt } from "./pencil";

const pose = (id: string) => linkView(id).pose;

describe("the pencil and its shadow (PencilPlace.cs)", () => {
  it("has the four places of the source", () => {
    expect(LINK_STATES.map((s) => [s.id, s.pose.tip, s.pose.reach])).toEqual([
      ["waiting", 104, 1],
      ["connected", 138, 1],
      ["paused", 82, 1],
      ["none", 204, 0],
    ]);
    expect([GROUND, GLIDE_MS]).toEqual([138, 350]);
  });

  it("starts and ends exactly on a place, and is halfway at half the time", () => {
    expect(glide(pose("waiting"), pose("connected"), 0)).toEqual(pose("waiting"));
    expect(glide(pose("waiting"), pose("connected"), GLIDE_MS)).toEqual(pose("connected"));
    expect(glide(pose("waiting"), pose("connected"), GLIDE_MS / 2).tip).toBe(121);
  });

  it("turns around on the way from exactly where it is, colours too", () => {
    const halfway = glide(pose("waiting"), pose("paused"), 140);
    expect(halfway).not.toEqual(pose("waiting"));
    expect(halfway).not.toEqual(pose("paused"));
    expect(glide(halfway, pose("none"), 0)).toEqual(halfway);
  });

  it("touches the shadow only when connected, and has none without an iPad", () => {
    const tipOf = (id: string) => Number(/L80 ([\d.]+)Z$/.exec(pencilArt(pose(id)).tip)![1]);
    expect(LINK_STATES.filter((s) => tipOf(s.id) === GROUND).map((s) => s.id)).toEqual(["connected"]);
    expect(LINK_STATES.filter((s) => !pencilArt(s.pose).shown).map((s) => s.id)).toEqual(["none"]);
  });
});
