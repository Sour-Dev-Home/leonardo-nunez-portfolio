import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const PAGES = [
  { name: "home", path: "/", status: 200 },
  { name: "case-study", path: "/projects/satisfactory-dash", status: 200 },
  { name: "lanes", path: "/projects/lanes", status: 200 },
  { name: "site", path: "/projects/leonardonunez-dev", status: 200 },
  { name: "metaphor", path: "/projects/metaphor-refantazio", status: 200 },
  { name: "gpu-fleet", path: "/projects/gpu-fleet", status: 200 },
  { name: "umbrapen", path: "/projects/umbrapen", status: 200 },
  { name: "underlid", path: "/projects/underlid", status: 200 },
  { name: "about", path: "/about", status: 200 },
  { name: "decisions", path: "/decisions", status: 200 },
  { name: "brush", path: "/brush", status: 200 },
  { name: "kit", path: "/kit", status: 200 },
  { name: "not-found", path: "/no-such-page", status: 404 },
];

/**
 * The case studies on the rail frame (frontmatter `frame: rail`, concept D), by page name: they have no head, hung
 * parts or "On this page" list, so the tests about those skip them, and each is checked in its own spec (listed in
 * SPECS). Read from the content, so a page that moves to the rail joins the group without a spec naming it.
 */
export const RAIL_PAGES: string[] = PAGES.filter(({ path }) => path.startsWith("/projects/"))
  .filter(({ path }) => {
    const dir = join(process.cwd(), "src/content/projects", path.slice("/projects/".length));
    const file = ["index.mdx", "index.md"].map((f) => join(dir, f)).find((f) => existsSync(f));
    const front = file ? /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, "utf8"))?.[1] ?? "" : "";
    return /^frame:\s*rail\s*$/m.test(front);
  })
  .map(({ name }) => name);

// A pull request runs only the tests for the pages whose built output it changes
// (scripts/e2e-select.ts). Tests in the per-page loops carry this tag; every other
// spec is listed in SPECS.
export const pageTag = (name: string) => `@page:${name}`;

// The pages each spec visits. "tagged": every test in it has a pageTag. []: it
// visits no built page and runs whenever any page changed. A spec missing here
// fails scripts/e2e-select.test.ts.
export const SPECS: Record<string, readonly string[] | "tagged"> = {
  "a11y.spec.ts": "tagged",
  "brush-page.spec.ts": ["brush"],
  "case-layout.spec.ts": ["case-study", "lanes", "site", "metaphor", "gpu-fleet", "umbrapen", "underlid", "decisions", "kit"],
  "checks.spec.ts": [],
  "edges.spec.ts": ["case-study", "lanes", "site", "metaphor", "kit"],
  "factories.spec.ts": ["case-study"],
  "figures.spec.ts": ["kit", "case-study"],
  "fonts.spec.ts": "tagged",
  "frames.spec.ts": ["case-study", "umbrapen"],
  "umbrapen-page.spec.ts": ["umbrapen"],
  "header.spec.ts": ["home", "about", "decisions"],
  "lanes-figure.spec.ts": ["kit"],
  "machine-states.spec.ts": ["case-study"],
  "gpu-fleet-page.spec.ts": ["gpu-fleet"],
  "satisfactory-dash-page.spec.ts": ["case-study"],
  "metaphor-page.spec.ts": ["metaphor"],
  "sources-list.spec.ts": ["gpu-fleet", "case-study", "metaphor", "umbrapen", "underlid"],
  "underlid-page.spec.ts": ["underlid", "home"],
  "metaphor-figures.spec.ts": ["metaphor"],
  "layout.spec.ts": "tagged",
  "loading-helpers.spec.ts": [],
  "loading.spec.ts": "tagged",
  "prerender.spec.ts": ["home", "case-study"],
  "sidenote.spec.ts": ["kit"],
  "signature.spec.ts": ["home", "case-study", "metaphor", "gpu-fleet"],
  "site-figure.spec.ts": ["site"],
  "type.spec.ts": ["home", "case-study", "lanes", "about", "kit"],
  "visual.spec.ts": "tagged",
  "walk-replay.spec.ts": ["metaphor"],
  "work.spec.ts": ["home"],
};
