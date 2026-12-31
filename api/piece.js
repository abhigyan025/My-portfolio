// Reading page for one essay or story: /essays/your-title, /stories/your-title
const SITE = "https://www.kumarabhigyan.ink";
const API = "https://zsm7toak.api.sanity.io/v2024-01-01/data/query/production";
const KINDS = { essay: ["essays", "Essays"], shortStory: ["stories", "Short Stories"] };

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const slugify = title => String(title ?? "").normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

function shell(head, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">${head}
<link rel="icon" href="/favicon.png"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital@0;1&family=Playfair+Display:wght@600&display=swap">
<style>
:root{--bg:#F5F0E8;--ink:#14110a;--soft:#665e56;--gold:#b5862a;--size:1.25rem}
@media(prefers-color-scheme:dark){:root{--bg:#0E0E10;--ink:#F5F0E8;--soft:#a39a8c}}
body{margin:0;background:var(--bg);color:var(--ink);font:var(--size)/1.65 'EB Garamond',Georgia,serif}
main{max-width:620px;margin:auto;padding:24px 26px 80px}
a{color:var(--gold);text-decoration:none}
h1{font:600 2rem/1.2 'Playfair Display',serif;text-align:center;margin:40px 0 8px}
.meta{text-align:center;color:var(--soft);font-size:1rem}
.meta::after{content:"❦";display:block;color:var(--gold);margin:14px 0 28px}
article p{margin:0;text-indent:1.5em;text-align:justify;hyphens:auto}
article p:first-child{text-indent:0}
article p:first-child::first-letter{float:left;font-size:3.4em;line-height:.85;padding:4px 8px 0 0;color:var(--gold)}
.bar{position:fixed;top:0;left:0;height:3px;width:0;background:var(--gold)}
.row{display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap}
button,.share{min-height:44px;padding:0 18px;border:1px solid var(--gold);border-radius:999px;background:none;color:inherit;font:1rem Georgia,serif;display:inline-flex;align-items:center}
.share-row{justify-content:center;margin:40px 0}
.next{display:block;text-align:center;margin:24px 0}
footer{text-align:center;color:var(--soft);font-style:italic;font-size:1rem;margin-top:56px}
</style></head><body>${body}</body></html>`;
}

export function render(type, slug, items, settings = {}) {
  const [path, label] = KINDS[type];
  const index = items.findIndex(item => slugify(item.title) === slug);
  if (index < 0) {
    return { status: 404, html: shell("<title>Not found — Kumar Abhigyan</title>", `<main><h1>This piece isn’t here</h1><p class="meta"><a href="/${path}">All ${label}</a></p></main>`) };
  }
  const item = items[index];
  const next = items.length > 1 ? items[(index + 1) % items.length] : null;
  const lines = String(item.body ?? "").split(/\n+/).map(line => line.trim()).filter(Boolean);
  const minutes = Math.max(1, Math.round(String(item.body ?? "").trim().split(/\s+/).length / 200));
  const url = `${SITE}/${path}/${encodeURIComponent(slug)}`;
  const title = `${item.title} — Kumar Abhigyan`;
  const description = item.excerpt || lines[0]?.slice(0, 155) || "";
  const schema = JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: item.title, description, url, image: `${SITE}/og.png`,
    author: { "@type": "Person", "@id": `${SITE}/#author`, name: "Kumar Abhigyan", url: `${SITE}/` } }).replace(/</g, "\\u003c");
  const head = `<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${schema}</script>`;
  const body = `<div class="bar" id="bar"></div><main>
<div class="row"><a href="/${path}">← ${label}</a><span><button type="button" data-step="-.12">A−</button> <button type="button" data-step=".12">A+</button></span></div>
<h1>${esc(item.title)}</h1><p class="meta">Kumar Abhigyan · ${minutes} min read</p>
<article>${lines.map(line => `<p>${esc(line)}</p>`).join("")}</article>
<div class="row share-row"><a class="share" href="https://wa.me/?text=${encodeURIComponent(`${item.title} ${url}`)}">Share on WhatsApp</a><a class="share" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(item.title)}&url=${encodeURIComponent(url)}">Share on X</a></div>
${next ? `<a class="next" href="/${path}/${encodeURIComponent(slugify(next.title))}">Next: ${esc(next.title)} →</a>` : ""}
<footer><p>${esc(settings.heroQuote || "Not yet corpses. Still we rot.")}</p><p>${esc(settings.footerQuote || "We suffer more in imagination than reality")}</p></footer></main>
<script>
let size = 1.25;
document.querySelectorAll("[data-step]").forEach(b => b.onclick = () => {
  size = Math.min(1.8, Math.max(1, size + Number(b.dataset.step)));
  document.documentElement.style.setProperty("--size", size + "rem");
});
addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.getElementById("bar").style.width = (max > 0 ? scrollY / max * 100 : 0) + "%";
}, { passive: true });
</script>
<script defer src="/_vercel/insights/script.js"></script>`;
  return { status: 200, html: shell(head, body) };
}

export default async function handler(req, res) {
  const type = req.query.type === "shortStory" ? "shortStory" : "essay";
  try {
    const query = `{"items": *[_type=="${type}" && hidden != true] | order(order asc){title,excerpt,body}, "settings": *[_id=="siteSettings"][0]{heroQuote,footerQuote}}`;
    const response = await fetch(`${API}?query=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error(`Sanity ${response.status}`);
    const { result } = await response.json();
    const page = render(type, String(req.query.slug || ""), result.items, result.settings || {});
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(page.status).send(page.html);
  } catch (error) {
    console.error(error);
    return res.status(502).send("Could not load this piece. Please try again.");
  }
}
