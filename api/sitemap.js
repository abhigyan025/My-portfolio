// Sitemap with the fixed pages plus every visible essay and story.
import { slugify } from "./piece.js";

const SITE = "https://www.kumarabhigyan.ink";
const API = "https://zsm7toak.api.sanity.io/v2024-01-01/data/query/production";

export default async function handler(req, res) {
  const paths = ["", "about", "books", "stories", "essays", "updates", "contact"];
  try {
    const query = '*[_type in ["essay","shortStory"] && hidden != true]{_type,title}';
    const response = await fetch(`${API}?query=${encodeURIComponent(query)}`);
    const { result } = await response.json();
    result.forEach(item => {
      const slug = slugify(item.title);
      if (slug) paths.push(`${item._type === "essay" ? "essays" : "stories"}/${encodeURIComponent(slug)}`);
    });
  } catch (error) {
    console.error(error);
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(path => `  <url><loc>${SITE}/${path}</loc></url>`).join("\n")}\n</urlset>\n`);
}
