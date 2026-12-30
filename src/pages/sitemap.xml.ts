import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { hasCaseStudy } from "../lib/projects";

// Static: built once into dist/sitemap.xml. Not listed: /kit and the 404 page.
export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection("projects");
  const paths = ["/", "/about", "/decisions", "/brush", ...entries.filter(hasCaseStudy).map((entry) => `/projects/${entry.id}`)];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml" } });
};
