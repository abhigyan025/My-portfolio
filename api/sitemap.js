// Sitemap with the fixed pages plus every visible book page, essay and story.
import { SITE, slugify, query, hasPage } from "./_seo.js";

export default async function handler(req, res) {
  const entries = ["", "about", "books", "stories", "essays", "updates", "contact"].map(path => [path]);
  let loaded = true;
  try {
    const result = await query('*[_type in ["book","essay","shortStory"] && hidden != true]{_type,title,comingSoon,description,_updatedAt}');
    const folders = { book: "books", essay: "essays", shortStory: "stories" };
    result.forEach(item => {
      const slug = slugify(item.title);
      if (!slug || (item._type === "book" && !hasPage(item))) return;
      entries.push([`${folders[item._type]}/${encodeURIComponent(slug)}`, String(item._updatedAt ?? "").slice(0, 10)]);
    });
  } catch (error) {
    loaded = false;
    console.error(error);
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", loaded ? "public, max-age=0, s-maxage=600" : "no-store");
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    entries.map(([path, date]) => `  <url><loc>${SITE}/${path}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);
}
