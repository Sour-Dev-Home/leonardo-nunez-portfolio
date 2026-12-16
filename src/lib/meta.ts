export const DEFAULT_OG_IMAGE = "/og/default.png";
/** What /og/default.png shows, for og:image:alt. */
export const DEFAULT_OG_IMAGE_ALT = "Leonardo Nunez. I build software with AI coding agents and run it in production.";

export interface MetaInput {
  title: string;
  description: string;
  /** Root-relative path of the page, e.g. "/projects/satisfactory-dash". */
  path: string;
  /** Root-relative path of the preview image; defaults to DEFAULT_OG_IMAGE. */
  image?: string;
  /** What the preview image shows. Without it, a custom image gets no alt tag. */
  imageAlt?: string;
}

export interface MetaTag {
  name?: string;
  property?: string;
  content: string;
}

export interface Meta {
  title: string;
  canonical: string;
  tags: MetaTag[];
}

// Link previewers (LinkedIn, Slack) don't run JavaScript and ignore relative URLs,
// so every URL here is absolute and the tags are rendered at build time.
export function buildMeta(input: MetaInput, site: URL | string): Meta {
  const canonical = new URL(input.path, site).href;
  const image = new URL(input.image ?? DEFAULT_OG_IMAGE, site).href;
  // A missing alt is better than a wrong one: the default's alt only goes with the default picture.
  const alt = input.imageAlt ?? (input.image === undefined ? DEFAULT_OG_IMAGE_ALT : undefined);
  return {
    title: input.title,
    canonical,
    tags: [
      { name: "description", content: input.description },
      { property: "og:type", content: input.path.startsWith("/projects/") ? "article" : "website" },
      { property: "og:site_name", content: "Leonardo Nunez" },
      { property: "og:title", content: input.title },
      { property: "og:description", content: input.description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: image },
      ...(alt ? [{ property: "og:image:alt", content: alt }] : []),
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
