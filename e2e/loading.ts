import { join } from "node:path";
import type { Page, Route } from "@playwright/test";
import { mediaBoxes as boxes } from "../src/design/checks/checks";
import { inPage } from "./in-page";

/** Holds every image and video request (except the favicon) until released. */
export async function holdMedia(page: Page) {
  const waiting: Route[] = [];
  let released = false;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    const type = route.request().resourceType();
    // Routing turns off the browser cache, so fonts would make a slow round trip
    // and could miss font-display: optional's ~100 ms window. Serve them from
    // the build directly so they always arrive in time.
    if (type === "font") {
      return route.fulfill({ path: join(process.cwd(), "dist", url.pathname), contentType: "font/woff2" });
    }
    const isFavicon = url.pathname === "/favicon.svg";
    // Metaphor's paint is CSS masks on absolutely placed boxes: it can never move content, so it is not held.
    const isDecoration = /^\/images\/metaphor\/(title-blot|header-ink|header-burst|heading-blot)\.webp$/.test(url.pathname);
    if (!released && (type === "image" || type === "media") && !isFavicon && !isDecoration) waiting.push(route);
    else return route.continue();
  });
  return {
    held: () => waiting.length,
    // Continue the held requests; later ones pass straight through. (Unrouting
    // first would let Playwright continue them itself, and continuing twice throws.)
    release: async () => {
      released = true;
      await Promise.all(waiting.splice(0).map((r) => r.continue()));
    },
  };
}

/** Every image and video's rounded box (src/design/checks). */
export function mediaBoxes(page: Page) {
  return inPage(page, null, boxes);
}

// The Home cards are not listed: they overlap by design (each tucks 32px under the next, over bottom padding only), so
// it is their text that must not overlap. Anything outside an ancestor's clip (a card's closed details) is not visible.
const CONTENT = "h1, h2, h3, p, li, img, video, figure, pre, table, .button, .sidenote-note, .hang b";

/** Pairs of visible, non-nested content elements whose boxes intersect. */
export function overlaps(page: Page) {
  return page.evaluate((selector) => {
    // checkVisibility() also rules out content the browser keeps laid out but
    // doesn't render, such as the inside of a closed <details>.
    const els = [...document.querySelectorAll(selector)].filter((el) => {
      const r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0 && el.checkVisibility({ visibilityProperty: true }))) return false;
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        if (getComputedStyle(n).overflow === "visible") continue;
        const c = n.getBoundingClientRect();
        if (r.bottom <= c.top + 1 || r.top >= c.bottom - 1 || r.right <= c.left + 1 || r.left >= c.right - 1) return false;
      }
      return true;
    });
    const label = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(" ")[0] : ""} "${(el.textContent ?? "").trim().slice(0, 30)}"`;
    const found: string[] = [];
    const floatOf = (el: Element) => {
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).float !== "none") return n;
      return null;
    };
    const textLines = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    };
    const hit = (r: DOMRect, l: DOMRect) => Math.min(r.right, l.right) - Math.max(r.left, l.left) > 1 && Math.min(r.bottom, l.bottom) - Math.max(r.top, l.top) > 1;
    // Only a p or li in normal flow, unpainted, is made to wrap round a float by the browser.
    const wrapsRound = (el: Element) => {
      if (el.tagName !== "P" && el.tagName !== "LI") return false;
      const s = getComputedStyle(el);
      const painted = s.backgroundImage !== "none" || !/^(transparent|rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\))$/.test(s.backgroundColor);
      return s.float === "none" && (s.position === "static" || s.position === "relative") && !painted;
    };
    // The float's border box, the box of everything inside it, and its text lines: content can run past the border box.
    const floatBoxes = (float: Element) => [
      float.getBoundingClientRect(),
      ...[...float.querySelectorAll("*")].map((d) => d.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0),
      ...textLines(float),
    ];
    for (let i = 0; i < els.length; i++) {
      for (let j = i + 1; j < els.length; j++) {
        const [a, b] = [els[i], els[j]];
        if (a.contains(b) || b.contains(a)) continue;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (!(x > 1 && y > 1)) continue;
        // A floated part (a hung quote, a sidenote) sits inside the box of the paragraph that wraps round it. For a
        // paragraph or list item in normal flow with no background of its own, what matters is whether its lines of
        // text reach the float: the float's border box and everything inside it (which can spill out of that box).
        // Anything else (a table, a figure, a positioned or painted box) is drawn over the float if its box is.
        const [fa, fb] = [floatOf(a), floatOf(b)];
        if (!!fa !== !!fb) {
          const [float, other] = fa ? [fa, b] : [fb!, a];
          if (wrapsRound(other)) {
            const lines = textLines(other);
            const targets = floatBoxes(float);
            if (lines.length > 0 && !lines.some((l) => targets.some((t) => hit(t, l)))) continue;
          }
        }
        found.push(`${label(a)} overlaps ${label(b)}`);
      }
    }
    return found;
  }, CONTENT);
}

/** Pauses every running animation at `progress` (0 to 1) of its duration (of one cycle, for a looping one). A
 *  scroll-driven animation has no duration in time: its position is set as a percentage. */
export function scrubAnimations(page: Page, progress: number) {
  return page.evaluate((p) => {
    const animations = document.getAnimations();
    for (const animation of animations) {
      animation.pause();
      if (animation.timeline && !(animation.timeline instanceof DocumentTimeline)) {
        animation.currentTime = CSS.percent(p * 100);
        continue;
      }
      const timing = animation.effect?.getComputedTiming();
      const endTime = Number(timing?.endTime ?? 0);
      const end = Number.isFinite(endTime) ? endTime : Number(timing?.delay ?? 0) + Number(timing?.duration ?? 0);
      animation.currentTime = end * p;
    }
    return animations.length;
  }, progress);
}

// font-display: optional lets a late font lose its place for the whole visit, and only the two main faces are
// preloaded. A full-page picture also shows the others (the cover's italic quote on Home), so the same page came out
// in two versions. With "block" the text waits for its real font. The site itself is not changed.
export async function realFonts(page: Page) {
  await page.route(/\.css(\?|$)/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/font-display: ?optional/g, "font-display:block");
    await route.fulfill({ response, body });
  });
}
