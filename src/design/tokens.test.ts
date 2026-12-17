// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Direction 3 ("Loud"): no capitals in labels, no wide letter-spacing, and the
// new tokens exist. Reads the stylesheets themselves, so a regression fails here
// before anyone looks at a picture.
const dir = join(process.cwd(), "src", "design");
const sheets = readdirSync(dir)
  .filter((f) => f.endsWith(".css"))
  .map((f) => ({ f, css: readFileSync(join(dir, f), "utf-8") }));
const tokens = readFileSync(join(dir, "tokens.css"), "utf-8");

describe("design stylesheets", () => {
  it("never set text in capitals", () => {
    for (const { f, css } of sheets) expect(css, f).not.toMatch(/text-transform:\s*uppercase/);
  });

  it("never open the letters up by 0.04em or more", () => {
    for (const { f, css } of sheets) {
      for (const m of css.matchAll(/letter-spacing:\s*(-?[\d.]+)em/g)) {
        expect(Number(m[1]), `${f}: ${m[0]}`).toBeLessThan(0.04);
      }
    }
  });
});

describe("tokens.css", () => {
  it("uses SOFT 30 for the display face", () => {
    expect(tokens).toMatch(/--display-axes:\s*"SOFT" 30, "WONK" 1;/);
  });

  it("defines the hang, the heavy rule and the weights", () => {
    expect(tokens).toMatch(/--hang:\s*0rem;/);
    expect(tokens).toMatch(/--hang:\s*7rem;/);
    expect(tokens).toMatch(/--rule-heavy:\s*4px;/);
    expect(tokens).toMatch(/--w-light:\s*300;/);
    expect(tokens).toMatch(/--w-bold:\s*750;/);
    expect(tokens).toMatch(/--w-black:\s*800;/);
  });

  it("defines the text colour on the filled button for light and dark", () => {
    expect(tokens.match(/--on-accent:/g)).toHaveLength(2);
    expect(tokens).toMatch(/--on-accent:\s*#f3efe6;/);
    expect(tokens).toMatch(/--on-accent:\s*#17150f;/);
  });
});
