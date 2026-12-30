// Serves index.html with a title and description for each sub-page.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "https://www.kumarabhigyan.ink";
const PAGES = {
  about: ["About", "Growing up in Jharkhand, asking why the world works as it does, and the writing that came of it."],
  books: ["Books", "Books by Kumar Abhigyan, with previews, buying links and what is coming next."],
  stories: ["Short Stories", "Short stories by Kumar Abhigyan, along with a few classics worth reading."],
  essays: ["Essays", "Essays by Kumar Abhigyan on clarity, patterns and what lies beneath the surface."],
  updates: ["Latest", "New writing, releases and other updates from Kumar Abhigyan."],
  contact: ["Contact", "For readers, publishers, collaborators, or anyone who wants to talk about ideas."]
};

// The site scripts rewrite these tags after loading settings; this puts the page's own text back.
function keepMeta(title, description) {
  return `<script>
(() => {
  const title = ${JSON.stringify(title)}, description = ${JSON.stringify(description)};
  const keep = () => {
    if (document.title !== title) document.title = title;
    document.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"], meta[property="og:title"], meta[name="twitter:title"]').forEach(tag => {
      const value = (tag.getAttribute("name") || tag.getAttribute("property")).endsWith("title") ? title : description;
      if (tag.content !== value) tag.content = value;
    });
  };
  new MutationObserver(keep).observe(document.head, { subtree: true, childList: true, characterData: true, attributes: true });
})();
</script>`;
}

export function render(html, page) {
  if (!Object.hasOwn(PAGES, page)) return html;
  const [label, description] = PAGES[page];
  const title = `${label} — Kumar Abhigyan`;
  const url = `${SITE}/${page}`;
  const setContent = (source, attribute, value) =>
    source.replace(new RegExp(`(<meta ${attribute} content=")[^"]*(")`), (_, start, end) => start + value + end);

  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`);
  out = setContent(out, 'name="description"', description);
  out = setContent(out, 'property="og:title"', title);
  out = setContent(out, 'property="og:description"', description);
  out = setContent(out, 'property="og:url"', url);
  out = setContent(out, 'name="twitter:title"', title);
  out = setContent(out, 'name="twitter:description"', description);
  out = out.replace(/(<link rel="canonical" href=")[^"]*(")/, (_, start, end) => start + url + end);
  return out.replace("</head>", () => `${keepMeta(title, description)}\n</head>`);
}

export default function handler(req, res) {
  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  return res.status(200).send(render(html, String(req.query.page || "")));
}
