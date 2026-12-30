import { z } from "astro/zod";

// The shape of every project's frontmatter in src/content/projects/<slug>/index.md.
// src/content.config.ts uses this schema, so an invalid entry fails the build.
export const projectSchema = z.object({
  name: z.string().min(1),
  // The meta and link-preview description. Social cards show about 125 characters
  // on mobile and search results about 155, so the full card text is too long for it.
  summary: z.string().min(1).max(125),
  description: z.string().min(1),
  status: z.enum(["in-progress", "shipped"]),
  // A more specific badge than "In progress", e.g. "Pre-release · 6 builds". Only
  // say what is checked (CLAUDE.md rule 4). Shown on the card whatever the status.
  statusLabel: z.string().min(1).max(32).optional(),
  stack: z.array(z.string().min(1)).min(1),
  // Shown as a card under "Selected work" on Home; the others become plain lines under "More projects".
  featured: z.boolean().default(false),
  // The five tools a Home card shows (the case study keeps the full `stack`). Each must also be in `stack`.
  cardStack: z.array(z.string().min(1)).max(5).optional(),
  // Stopped on purpose: Home marks it "Retired".
  retired: z.boolean().default(false),
  repoUrl: z.url().optional(),
  liveUrl: z.url().optional(),
  // A page of this site that is the project itself, e.g. "/brush". "More projects" links to it.
  page: z.string().regex(/^\/[a-z0-9-]+$/).optional(),
  emphasis: z.enum(["primary", "secondary"]).optional(),
  order: z.number().int(),
  // One checked fact an opened Home card shows (the same words as the case study's). Cards without one show none.
  fact: z.string().min(1).max(120).optional(),
  // The day the case study's content last changed (YYYY-MM-DD), shown in its head as "Last updated". The
  // case-study page refuses to build without it. Whoever changes the page's text changes it in the same PR.
  updated: z.coerce.date().optional(),
  // A long case study shows "On this page", a list of its h2 sections. Off unless the page asks.
  toc: z.boolean().default(false),
  // "rail": the page brings its own rail (title, lead, section list) beside one text column (concept D, see
  // src/components/fleet/case), so the layout draws neither the case-study head nor "On this page". Off unless the
  // page asks. Not called `layout`: Astro's MDX reads that frontmatter key as a layout component to import.
  frame: z.enum(["rail"]).optional(),
  world: z.boolean().default(false),
  ogImage: z.string().startsWith("/").optional(),
  // Describes the ogImage for link previews (og:image:alt). Omit it rather than guess.
  ogImageAlt: z.string().min(1).max(160).optional(),
  // The work card's picture: shown in a 16:9 slot, cropped to fit (see docs/STYLE.md,
  // "Card covers"). `focus` is a CSS object-position, e.g. "50% 20%", for crops
  // that must keep a particular part in view.
  cover: z
    .object({
      src: z.string().startsWith("/"),
      focus: z
        .string()
        .regex(/^[\w%. -]+$/)
        .optional(),
      // An animated cover drawn in code (src/components/covers/), shown on the card instead
      // of `src`. `src` stays the project's still picture for everywhere else.
      anim: z.enum(["gpu-fleet-pipeline"]).optional(),
    })
    .optional(),
}).refine((p) => (p.cardStack ?? []).every((tool) => p.stack.includes(tool)), {
  message: "every cardStack entry must also be in stack",
  path: ["cardStack"],
});

export type ProjectData = z.infer<typeof projectSchema>;

export interface Project extends ProjectData {
  /** Set only when the project has a case-study page. */
  slug?: string;
}

export interface ProjectEntry {
  id: string;
  body?: string;
  data: ProjectData;
}

export function hasCaseStudy(entry: { body?: string }): boolean {
  return (entry.body ?? "").trim().length > 0;
}

export function toProjects(entries: ProjectEntry[]): Project[] {
  return [...entries]
    .sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name))
    .map((entry) => ({ ...entry.data, slug: hasCaseStudy(entry) ? entry.id : undefined }));
}
