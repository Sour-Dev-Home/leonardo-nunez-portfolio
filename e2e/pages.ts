export const PAGES = [
  { name: "home", path: "/", status: 200 },
  { name: "case-study", path: "/projects/satisfactory-dash", status: 200 },
  { name: "lanes", path: "/projects/lanes", status: 200 },
  { name: "site", path: "/projects/leonardonunez-dev", status: 200 },
  { name: "metaphor", path: "/projects/metaphor-refantazio", status: 200 },
  { name: "gpu-fleet", path: "/projects/gpu-fleet", status: 200 },
  { name: "about", path: "/about", status: 200 },
  { name: "decisions", path: "/decisions", status: 200 },
  { name: "kit", path: "/kit", status: 200 },
  { name: "not-found", path: "/no-such-page", status: 404 },
];

// A pull request runs only the tests for the pages whose built output it changes
// (scripts/e2e-select.ts). Tests in the per-page loops carry this tag; every other
// spec is listed in SPECS.
export const pageTag = (name: string) => `@page:${name}`;

// The pages each spec visits. "tagged": every test in it has a pageTag. []: it
// visits no built page and runs whenever any page changed. A spec missing here
// fails scripts/e2e-select.test.ts.
export const SPECS: Record<string, readonly string[] | "tagged"> = {
  "a11y.spec.ts": "tagged",
  "case-layout.spec.ts": ["case-study", "lanes", "site", "metaphor", "gpu-fleet", "decisions", "kit"],
  "checks.spec.ts": [],
  "edges.spec.ts": ["case-study", "lanes", "site", "metaphor", "gpu-fleet", "kit"],
  "factories.spec.ts": ["case-study"],
  "figures.spec.ts": ["kit", "case-study"],
  "fonts.spec.ts": "tagged",
  "frames.spec.ts": ["case-study", "gpu-fleet"],
  "header.spec.ts": ["home", "about", "decisions"],
  "lanes-figure.spec.ts": ["kit"],
  "machine-states.spec.ts": ["case-study"],
  "pipeline-figure.spec.ts": ["gpu-fleet"],
  "gpu-fleet-figures.spec.ts": ["gpu-fleet"],
  "metaphor-figures.spec.ts": ["metaphor"],
  "layout.spec.ts": "tagged",
  "loading-helpers.spec.ts": [],
  "loading.spec.ts": "tagged",
  "prerender.spec.ts": ["home", "case-study"],
  "sidenote.spec.ts": ["kit"],
  "site-figure.spec.ts": ["site"],
  "type.spec.ts": ["home", "case-study", "about", "kit"],
  "visual.spec.ts": "tagged",
  "walk-replay.spec.ts": ["metaphor"],
  "work.spec.ts": ["home"],
};
