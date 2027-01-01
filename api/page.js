// Renders the home page, the section pages and the book pages from template.html,
// so search engines receive each page's own tags and content without running scripts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE, NAME, AUTHOR, CACHE, esc, slugify, query, hasPage, clip, author, website, breadcrumbs, headTags } from "./_seo.js";

const PAGES = {
  about: { label: "About", title: "About Kumar Abhigyan — Indian Author from Jharkhand",
    description: "About Kumar Abhigyan, a young Indian author from Jharkhand: where he grew up, the questions behind his work and why he writes." },
  books: { label: "Books", title: "Books by Kumar Abhigyan — Young Indian Author",
    description: "Books by Kumar Abhigyan, a young Indian author from Jharkhand, with previews, buying links and what is coming next.",
    intro: "Books by Kumar Abhigyan, a young Indian author from Jharkhand.", list: "All books by Kumar Abhigyan" },
  stories: { label: "Short Stories", title: "Short Stories by Kumar Abhigyan, Indian Author",
    description: "Read short stories in English by Kumar Abhigyan, a contemporary Indian author from Jharkhand, plus a few classics worth reading.",
    intro: "Short stories in English by Kumar Abhigyan, an Indian author from Jharkhand.", list: "Stories by Kumar Abhigyan" },
  essays: { label: "Essays", title: "Essays by Kumar Abhigyan — Indian Writer from Jharkhand",
    description: "Essays by Indian author Kumar Abhigyan on clarity, patterns and what lies beneath the surface.",
    intro: "Essays by Kumar Abhigyan on clarity, patterns and what lies beneath the surface.", list: "Essays by Kumar Abhigyan" },
  updates: { label: "Latest", title: "Latest Updates — Kumar Abhigyan, Indian Author",
    description: "New writing, releases and other updates from Indian author Kumar Abhigyan.",
    intro: "New writing and releases from Kumar Abhigyan." },
  contact: { label: "Contact", title: "Contact Kumar Abhigyan — Author from Jharkhand, India",
    description: "Contact Indian author Kumar Abhigyan. For readers, publishers, collaborators, or anyone who wants to talk about ideas." }
};
const HOME = {
  title: "Kumar Abhigyan — Young Indian Author from Jharkhand",
  description: "The official website of Kumar Abhigyan, a young Indian author from Jharkhand. Read his books, short stories and essays."
};
// Facts taken from the book's public store listing. Anything typed in the admin panel wins.
// https://store.pothi.com/book/kumar-abhigyan-world-indian-teenagers-pov/
const VERIFIED = {
  "the-world-from-an-indian-teenagers-pov": { subtitle: "Understanding Society Through a Young Mind", publisher: NAME, isbn: "9789355255747", pages: "689", language: "en" }
};

const withFacts = book => ({ ...VERIFIED[slugify(book.title)], ...Object.fromEntries(Object.entries(book).filter(([, v]) => v !== "" && v != null)) });
const webURL = value => /^https?:\/\//i.test(String(value ?? "").trim()) ? String(value).trim() : "";
const localFile = value => /^\/?[\w-]+\.(jpe?g|png)$/i.test(value) ? `/${value.replace(/^\//, "")}` : "";

// original: the file for sharing tags. shown: a smaller copy for the page.
function cover(book) {
  const raw = String(book.coverUrl ?? "").trim();
  const file = localFile(raw);
  if (file) return { original: `${SITE}${file}`, shown: `/_vercel/image?url=${encodeURIComponent(file)}&w=640&q=75`, source: file };
  const url = webURL(raw);
  if (!url) return null;
  return { original: url, shown: url.startsWith("https://cdn.sanity.io/") ? `${url}?w=640&auto=format` : url, source: url };
}
const coverImg = (book, attributes) => {
  const picture = cover(book);
  return picture ? `<img src="${esc(picture.shown)}" data-src="${esc(picture.source)}" alt="Cover of ${esc(book.title)} by ${NAME}" width="600" height="800" ${attributes}>` : "";
};
const bookLink = (book, inner) => hasPage(book) ? `<a href="/books/${esc(encodeURIComponent(slugify(book.title)))}">${inner}</a>` : inner;

function buttons(book, buyLabel = "Buy") {
  const demo = webURL(book.demoLink), buy = webURL(book.buyLink);
  return `<div class="btns">${demo ? `<button class="btn primary demoBtn" type="button" data-demo="${esc(demo)}">Read Demo</button>` : ""}${
    buy ? `<a class="btn secondary" href="${esc(buy)}" target="_blank" rel="noopener noreferrer">${buyLabel}</a>` : ""}</div>`;
}

const bookCard = (book, i) => `<article class="book" data-ssr>
<span class="book-index">${String(i + 1).padStart(2, "0")}</span>
<div class="book-cover-wrap">${bookLink(book, coverImg(book, 'loading="lazy"'))}</div>
<h3>${bookLink(book, esc(book.title || "Untitled"))}</h3>
<p class="book-excerpt">${esc(book.tagline)}</p>
${book.comingSoon ? `<span class="read-time">Coming Soon</span>` : buttons(book)}</article>`;

const featuredBook = book => `${coverImg(book, 'loading="lazy"')}<div class="featured-content" data-ssr>
<span class="read-time">Latest Release</span><h2>${bookLink(book, esc(book.title || "Untitled"))}</h2><p>${esc(book.tagline)}</p>${buttons(book, "Buy Ebook")}</div>`;

const minutes = body => Math.max(1, Math.round(String(body ?? "").trim().split(/\s+/).length / 200));

function writing(items, folder, noun) {
  if (!items.length) return {};
  const featured = items.find(item => item.featured) || items[0];
  const link = (item, style, label) => `<a class="btn ${style} essayBtn" href="/${folder}/${esc(encodeURIComponent(slugify(item.title)))}">${label}</a>`;
  return {
    featured: `<span class="read-time" data-ssr>Featured</span><h3>${esc(featured.title)}</h3><p>${esc(featured.excerpt)}</p><div style="margin-top:24px">${link(featured, "primary", `Read Featured ${noun}`)}</div>`,
    cards: items.filter(item => item !== featured).map(item => `<article class="essay-card" data-ssr><span class="read-time">${minutes(item.body)} min read</span><h3>${esc(item.title)}</h3><p>${esc(item.excerpt)}</p>${link(item, "secondary", "Read")}</article>`).join("")
  };
}

const updateItem = update => {
  const date = update.date ? new Date(update.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  return `<div class="update-item" data-ssr><div class="update-date">${esc(date)}</div><div class="update-text">${esc(update.text)}</div></div>`;
};

function bookNode(book) {
  const url = `${SITE}/books/${encodeURIComponent(slugify(book.title))}`;
  const picture = cover(book);
  const pages = Number(book.pages);
  return {
    "@type": "Book", "@id": `${url}#book`, name: book.title, url, author: AUTHOR,
    ...(book.subtitle && { alternativeHeadline: book.subtitle }),
    ...((book.description || book.tagline) && { description: clip(book.description || book.tagline, 500) }),
    ...(picture && { image: picture.original }),
    ...(book.publisher && { publisher: { "@type": book.publisher === NAME ? "Person" : "Organization", name: book.publisher } }),
    ...(book.isbn && { isbn: String(book.isbn) }),
    ...(pages > 0 && { numberOfPages: pages }),
    ...(book.published && { datePublished: book.published }),
    ...(book.language && { inLanguage: book.language })
  };
}

// Puts content between <!--key--> and <!--/key-->; with nothing to add, the loading text stays.
const fill = (html, key, content) => content ? html.replace(new RegExp(`<!--${key}-->[\\s\\S]*?<!--/${key}-->`), () => content) : html;
const cut = (html, pattern) => html.match(pattern)?.[0] || "";

function onlyMain(html, page, inner) {
  const reader = cut(html, /<!--reader-->[\s\S]*?<!--\/reader-->/);
  return html.replace(/<body data-page="home">/, `<body data-page="${page}">`)
    .replace(/<div id="intro"[\s\S]*?<!--\/intro-->/, "")
    .replace(/<main>[\s\S]*<\/main>/, () => `<main>\n<span id="home"></span>\n${inner}\n${reader}\n</main>`);
}

// A section page is its own section only, with that section's title as the page heading.
function sectionPage(html, page) {
  const { intro, list } = PAGES[page];
  let section = cut(html, new RegExp(`<section id="${page}"[\\s\\S]*?</section>`));
  // Contact keeps the signup box above it, so its page heading is hidden and comes first.
  if (page === "contact") {
    const signup = cut(html, /<section class="subscribe[\s\S]*?<\/section>/);
    return onlyMain(html, page, `<h1 class="sr-only">Contact ${NAME}</h1>\n${signup}\n${section}`);
  }
  section = section.replace(/<h2 class="section-title">([\s\S]*?)<\/h2>/, (_, text) =>
    `<h1 class="section-title">${text}</h1>${intro ? `\n<p class="page-intro">${esc(intro)}</p>` : ""}${list ? `\n<h2 class="sr-only">${esc(list)}</h2>` : ""}`);
  return onlyMain(html, page, section);
}

function bookPage(html, book, others) {
  const paragraphs = String(book.description ?? "").split(/\n+/).map(line => line.trim()).filter(Boolean);
  const facts = [["Publisher", book.publisher], ["ISBN", book.isbn], ["Pages", book.pages], ["Published", book.published]].filter(([, value]) => value);
  const inner = `<section id="book" class="featured book-page"><div class="container">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/books">Books</a> / <span aria-current="page">${esc(book.title)}</span></nav>
<div class="featured-grid">${coverImg(book, 'fetchpriority="high"')}<div class="featured-content" data-ssr>
<h1>${esc(book.title)}</h1>
${book.subtitle ? `<p class="book-subtitle">${esc(book.subtitle)}</p>` : ""}
<p class="book-by">A book by <a href="/about">${NAME}</a></p>
<p>${esc(book.tagline)}</p>
${book.comingSoon ? `<span class="read-time">Coming Soon</span>` : buttons(book)}
</div></div>
${paragraphs.length ? `<div class="book-text"><h2>About the book</h2>${paragraphs.map(line => `<p>${esc(line)}</p>`).join("")}</div>` : ""}
${facts.length ? `<dl class="book-facts">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>` : ""}
${others.length ? `<div class="book-text"><h2>More books by ${NAME}</h2><ul>${others.map(other => `<li>${bookLink(other, esc(other.title))}</li>`).join("")}</ul></div>` : ""}
</div></section>`;
  return onlyMain(html, "book", inner);
}

// data is null when the content store can't be reached.
export function render(template, page, slug, data) {
  const settings = data?.settings || {};
  const books = (data?.books || []).map(withFacts);
  const published = books.filter(book => hasPage(book) && !book.comingSoon);
  const person = author(settings);
  const put = (html, tags) => html.replace("<!--seo-->", () => tags);

  if (page === "book") {
    const book = books.find(item => hasPage(item) && slugify(item.title) === slug);
    if (!book) {
      if (!data) return { status: 503, html: "Could not load this book. Please try again." };
      const inner = `<section id="book" class="featured book-page"><div class="container"><h1>This book isn’t here</h1><p><a href="/books">All books by ${NAME}</a></p></div></section>`;
      return { status: 404, html: put(onlyMain(template, "book", inner), headTags({ title: `Book not found — ${NAME}`, noindex: true })) };
    }
    const path = `/books/${encodeURIComponent(slug)}`;
    const picture = cover(book);
    const tags = headTags({
      title: `${book.title} — Book by ${NAME}`,
      description: clip(`${book.title} is a book by ${NAME}, an Indian author from Jharkhand. ${book.tagline || book.description || ""}`),
      path, type: "book", image: picture?.original, imageAlt: `Cover of ${book.title}`,
      nodes: [person, website, bookNode(book), breadcrumbs([["Home", "/"], ["Books", "/books"], [book.title, path]])]
    });
    return { status: 200, html: put(bookPage(template, book, books.filter(other => other !== book && other.title)), tags) };
  }

  const known = Object.hasOwn(PAGES, page);
  let html = known ? sectionPage(template, page) : template;

  if (data) {
    const hidden = name => settings[`hide${name}`] === "yes";
    if (books.length && !hidden("Books")) html = fill(html, "books", books.map(bookCard).join(""));
    if (books.length && !hidden("Featured")) html = fill(html, "featured", featuredBook(books.find(book => book.featured) || books[0]));
    for (const [key, items, noun, name] of [["stories", data.stories, "Story", "Stories"], ["essays", data.essays, "Essay", "Essays"]]) {
      if (hidden(name)) continue;
      const { featured, cards } = writing((items || []).filter(item => slugify(item.title)), key, noun);
      html = fill(fill(html, `${key}-featured`, featured), key, cards);
    }
    if (!hidden("Updates")) html = fill(html, "updates", (data.updates || []).map(updateItem).join(""));
    const soft = list => list?.length > 1 ? `${list.length - 1}+` : String(list?.length ?? 0);
    for (const [id, value] of [["statBooksCount", books.length], ["statEssaysCount", soft(data.essays)], ["statStoriesCount", soft(data.stories)]]) {
      html = html.replace(new RegExp(`(id="${id}">)[^<]*`), (_, start) => start + value);
    }
  }

  const path = known ? `/${page}` : "/";
  const meta = known ? PAGES[page] : {
    title: settings.titleSuffix ? `${settings.siteName || NAME} — ${settings.titleSuffix}` : HOME.title,
    description: settings.siteDescription || HOME.description
  };
  const nodes = [person, website];
  if (!known || page === "books") nodes.push(...published.map(bookNode));
  if (known) nodes.push(breadcrumbs([["Home", "/"], [meta.label, path]]));
  if (page === "about") nodes.push({ "@type": "ProfilePage", "@id": `${SITE}/about#profile`, url: `${SITE}/about`, mainEntity: AUTHOR });
  return { status: 200, html: put(html, headTags({ title: meta.title, description: meta.description, path, nodes })) };
}

const CONTENT = `{
  "settings": *[_id=="siteSettings"][0],
  "books": *[_type=="book" && hidden != true] | order(order asc),
  "essays": *[_type=="essay" && hidden != true] | order(order asc){title,excerpt,body,featured},
  "stories": *[_type=="shortStory" && hidden != true] | order(order asc){title,excerpt,body,featured},
  "updates": *[_type=="update" && hidden != true] | order(date desc){text,date}
}`;

export default async function handler(req, res) {
  const template = readFileSync(join(process.cwd(), "template.html"), "utf8");
  let data = null;
  try {
    data = await query(CONTENT);
  } catch (error) {
    console.error(error);
  }
  const page = render(template, String(req.query.page || "home"), String(req.query.slug || ""), data);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", data && page.status === 200 ? CACHE : "no-store");
  if (page.status === 503) res.setHeader("Retry-After", "60");
  return res.status(page.status).send(page.html);
}
