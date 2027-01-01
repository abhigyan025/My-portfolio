// Shared by the page, piece and sitemap functions. The "_" keeps Vercel from serving it.
export const SITE = "https://www.kumarabhigyan.ink";
export const NAME = "Kumar Abhigyan";
const API = "https://zsm7toak.api.sanity.io/v2024-01-01/data/query/production";
export const AUTHOR = { "@id": `${SITE}/#author` };
export const CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=86400";

export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const slugify = title => String(title ?? "").normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

export async function query(groq) {
  const response = await fetch(`${API}?query=${encodeURIComponent(groq)}`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Sanity ${response.status}`);
  return (await response.json()).result;
}

// A coming-soon book gets its own page only once it has a long description.
export const hasPage = book => Boolean(slugify(book.title) && (!book.comingSoon || book.description));

export function clip(text, max = 160) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export function author(settings = {}) {
  const profiles = [settings.instagramUrl || "https://www.instagram.com/kumar.abhigyan_",
    settings.linkedinUrl || "https://www.linkedin.com/in/kumar-abhigyan-6891083b4"];
  return {
    "@type": "Person", ...AUTHOR, name: NAME, url: `${SITE}/`, jobTitle: "Author",
    description: "Indian author from Jharkhand who writes books, short stories and essays.",
    nationality: { "@type": "Country", name: "India" },
    homeLocation: { "@type": "Place", name: "Jharkhand, India" },
    sameAs: profiles.filter(url => /^https:\/\//.test(url))
  };
}

export const website = {
  "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: NAME, inLanguage: "en",
  description: "The official website of Kumar Abhigyan, an Indian author from Jharkhand.",
  author: AUTHOR, publisher: AUTHOR
};

export const breadcrumbs = trail => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` }))
});

// Title, description, canonical, Open Graph, Twitter and JSON-LD for one page.
export function headTags({ title, description, path, type = "website", image, imageAlt, nodes = [], noindex = false }) {
  if (noindex) return `<title>${esc(title)}</title>\n<meta name="robots" content="noindex" />`;
  const url = `${SITE}${path}`;
  const picture = image || `${SITE}/og.png`;
  const alt = imageAlt || `${NAME}, Indian author`;
  const meta = (attribute, key, value) => `<meta ${attribute}="${key}" content="${esc(value)}" />`;
  return [
    `<title>${esc(title)}</title>`,
    meta("name", "description", description),
    meta("name", "author", NAME),
    `<link rel="canonical" href="${esc(url)}" />`,
    meta("property", "og:type", type),
    meta("property", "og:site_name", NAME),
    meta("property", "og:locale", "en_IN"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:url", url),
    meta("property", "og:image", picture),
    meta("property", "og:image:alt", alt),
    ...(image ? [] : [meta("property", "og:image:width", "1200"), meta("property", "og:image:height", "630")]),
    meta("name", "twitter:card", image ? "summary" : "summary_large_image"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
    meta("name", "twitter:image", picture),
    meta("name", "twitter:image:alt", alt),
    `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c")}</script>`
  ].join("\n");
}
