import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { projectSchema } from "./lib/projects";
import { decisionSchema } from "./lib/decisions";

// One folder per project: src/content/projects/<slug>/index.md(x). The folder name
// is the entry id and the case-study URL. A file with no body is a data-only project.
const projects = defineCollection({
  loader: glob({
    pattern: "*/index.{md,mdx}",
    base: "./src/content/projects",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: projectSchema,
});

// One file per decision on /decisions, named by its id (gpu-fleet-0002.md). Frontmatter only.
const decisions = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/decisions" }),
  schema: decisionSchema,
});

export const collections = { projects, decisions };
