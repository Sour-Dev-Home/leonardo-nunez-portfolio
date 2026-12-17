import { describe, it, expect } from "vitest";
import { buildMeta, DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_ALT } from "./meta";

const SITE = "https://example.pages.dev";

function tag(meta: ReturnType<typeof buildMeta>, key: string): string | undefined {
  return meta.tags.find((t) => t.property === key || t.name === key)?.content;
}

describe("buildMeta", () => {
  const home = buildMeta({ title: "Home", description: "Desc", path: "/" }, SITE);
  const page = buildMeta(
    { title: "Case", description: "About it", path: "/projects/x", image: "/img/x.png" },
    SITE,
  );

  it("makes the canonical and og:url absolute", () => {
    expect(page.canonical).toBe("https://example.pages.dev/projects/x");
    expect(tag(page, "og:url")).toBe("https://example.pages.dev/projects/x");
  });

  it("makes og:image absolute, falling back to the default image", () => {
    expect(tag(page, "og:image")).toBe("https://example.pages.dev/img/x.png");
    expect(tag(home, "og:image")).toBe(`https://example.pages.dev${DEFAULT_OG_IMAGE}`);
  });

  it("uses article for case studies and website elsewhere", () => {
    const about = buildMeta({ title: "About", description: "D", path: "/about" }, SITE);
    expect(tag(home, "og:type")).toBe("website");
    expect(tag(about, "og:type")).toBe("website");
    expect(tag(page, "og:type")).toBe("article");
  });

  it("puts og:image:alt right after og:image: the default alt with the default picture, the given alt otherwise", () => {
    const order = (m: ReturnType<typeof buildMeta>) => m.tags.map((t) => t.property ?? t.name);
    expect(order(home)).toContain("og:image:alt");
    expect(order(home).indexOf("og:image:alt")).toBe(order(home).indexOf("og:image") + 1);
    expect(tag(home, "og:image:alt")).toBe(DEFAULT_OG_IMAGE_ALT);
    const withAlt = buildMeta(
      { title: "C", description: "D", path: "/projects/x", image: "/img/x.png", imageAlt: "Custom alt" },
      SITE,
    );
    expect(tag(withAlt, "og:image:alt")).toBe("Custom alt");
  });

  it("emits no alt tag when a custom picture has no alt", () => {
    expect(tag(page, "og:image:alt")).toBeUndefined();
  });

  it("repeats title and description in the description, og and twitter tags", () => {
    expect(page.title).toBe("Case");
    expect(tag(page, "description")).toBe("About it");
    expect(tag(page, "og:title")).toBe("Case");
    expect(tag(page, "og:description")).toBe("About it");
    expect(tag(page, "twitter:card")).toBe("summary_large_image");
  });

  it("accepts the site as a URL object", () => {
    expect(buildMeta({ title: "T", description: "D", path: "/" }, new URL(SITE)).canonical).toBe(
      "https://example.pages.dev/",
    );
  });
});
