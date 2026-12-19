import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse, type HTMLElement } from "node-html-parser";

export const SITE = "https://leonardonunez.dev";
const DIST = join(process.cwd(), "dist");

export function distFileExists(path: string): boolean {
  return existsSync(join(DIST, path));
}

export function page(file: string): HTMLElement {
  if (!distFileExists(file)) {
    throw new Error(`dist/${file} doesn't exist. Run npm run build first.`);
  }
  return parse(readFileSync(join(DIST, file), "utf-8"));
}

export function metaContent(doc: HTMLElement, selector: string): string | undefined {
  return doc.querySelector(selector)?.getAttribute("content");
}

export function hrefs(doc: HTMLElement): string[] {
  return doc.querySelectorAll("a[href]").map((a) => a.getAttribute("href") ?? "");
}

/** Every file in the build, as slash-separated paths relative to dist/. */
export function builtFiles(): string[] {
  return readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(DIST.length + 1).replace(/\\/g, "/"));
}

/** Every HTML page in the build, relative to dist/. */
export function builtPages(): string[] {
  return builtFiles().filter((f) => f.endsWith(".html"));
}

/** All CSS the build ships: stylesheet files plus <style> blocks inlined into pages. */
export function builtCss(): string {
  const astroDir = join(DIST, "_astro");
  const files = existsSync(astroDir)
    ? readdirSync(astroDir)
        .filter((f) => f.endsWith(".css"))
        .map((f) => readFileSync(join(astroDir, f), "utf-8"))
    : [];
  const inline = readdirSync(DIST, { recursive: true, encoding: "utf-8" })
    .filter((f) => f.endsWith(".html"))
    .flatMap((f) => page(f.replace(/\\/g, "/")).querySelectorAll("style").map((s) => s.text));
  return [...files, ...inline].join("\n");
}

/** The six section names every case study draws from, in the order they appear. */
export const SECTION_NAMES = ["In short", "The problem", "The approach", "Results", "Trade-offs", "What’s next"];

/** True when `actual` is a subset of `allowed` that keeps `allowed`'s order. */
export function isOrderedSubset(actual: string[], allowed: string[]): boolean {
  let from = 0;
  for (const name of actual) {
    const at = allowed.indexOf(name, from);
    if (at === -1) return false;
    from = at + 1;
  }
  return true;
}

/** The most words a case study may show, outside closed details, figures and Sources, up to the end of "Results". */
export const READ_LIMIT = 1100;

/**
 * The most words gpu-fleet shows without opening anything. The owner's decision of 2026-12-17: short pages don't
 * showcase the engineering, so concept D (opens with Why, Who, How, What, then the system, seven hard problems, what was
 * measured, what broke, how it's checked, trade-offs and the pipeline) is longer than READ_LIMIT, which still holds
 * for the other case studies. Measured with visibleReadWords on the built page: 1,637 words (the old page: 1,099); 1,927 with the agent-jobs problem (2026-12-19);
 * the limit is that plus about 10%.
 */
export const GPU_FLEET_READ_LIMIT = 2100;

/**
 * The words a visitor reads without opening anything, from the top of the case-study body to the next h2 after
 * "Results" (Trade-offs). Closed `<details>`, figures (`figure`), Sources lines and the "Goals" list are left out.
 */
export function visibleReadWords(body: HTMLElement): number {
  const skip = (el: HTMLElement) => ["DETAILS", "FIGURE", "SCRIPT", "STYLE"].includes(el.tagName) || /\b(sources|fig-goals)\b/.test(el.getAttribute("class") ?? "");
  const words = (el: HTMLElement): number => {
    let n = 0;
    for (const child of el.childNodes) {
      if (child.nodeType === 3) n += child.text.split(/\s+/).filter(Boolean).length;
      else if (child.nodeType === 1 && !skip(child as HTMLElement)) n += words(child as HTMLElement);
    }
    return n;
  };
  let total = 0;
  let seenResults = false;
  for (const el of body.childNodes) {
    if (el.nodeType !== 1) continue;
    const e = el as HTMLElement;
    if (e.tagName === "H2") {
      if (seenResults) break;
      if (e.text.trim() === "Results") seenResults = true;
    }
    if (!skip(e)) total += words(e);
  }
  return total;
}

/**
 * The case studies on the rail frame (frontmatter `frame: rail`), read from the content, so a page that moves to the
 * rail joins the group without a test naming it. Slugs, in the order of the content folder.
 */
export function railStudies(): string[] {
  const dir = join(process.cwd(), "src/content/projects");
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((slug) => {
      const file = ["index.mdx", "index.md"].map((f) => join(dir, slug, f)).find((f) => existsSync(f));
      const front = file ? /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, "utf-8"))?.[1] ?? "" : "";
      return /^frame:\s*rail\s*$/m.test(front);
    });
}

/**
 * The most words satisfactory-dash shows without opening anything. The owner's decision of 2026-12-17 (the same as
 * GPU_FLEET_READ_LIMIT above): short pages don't showcase the engineering, so the concept D page is longer than
 * READ_LIMIT, which still holds for the other case studies. Measured with visibleReadWords on the built page: 2,904
 * words (the old page: 4,341); the limit is that plus about 10%.
 */
export const SATISFACTORY_READ_LIMIT = 3200;

/**
 * The most words the Metaphor case study shows without opening anything. The owner's decision of 2026-12-17 (the same
 * as GPU_FLEET_READ_LIMIT above): short pages don't showcase the engineering, so the concept D page is longer than
 * READ_LIMIT, which still holds for the other case studies. Measured with visibleReadWords on the built page: 2,993
 * words (the old page, counted the same way over its whole body: 2,177); the limit is that plus about 10%.
 */
export const METAPHOR_READ_LIMIT = 3300;

/** The CSS one built page loads: the stylesheets it links plus its own inlined <style> blocks. */
export function pageCss(file: string): string {
  const doc = page(file);
  const linked = doc
    .querySelectorAll('link[rel="stylesheet"]')
    .map((l) => join(DIST, l.getAttribute("href")!.replace(/^\//, "")))
    .filter((f) => existsSync(f))
    .map((f) => readFileSync(f, "utf-8"));
  return [...linked, ...doc.querySelectorAll("style").map((s) => s.text)].join("\n");
}
