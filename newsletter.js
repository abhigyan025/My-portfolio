/* Site add-ons. Loaded before script.js (file name kept so index.html is unchanged). */
(() => {
  // Visitor counts, or ?preview=1 to see hidden items (preview visits are not counted).
  if (!new URLSearchParams(location.search).has("preview")) {
    document.head.append(Object.assign(document.createElement("script"), { src: "/_vercel/insights/script.js", defer: true }));
  } else document.addEventListener("DOMContentLoaded", () => {
    const fetchLive = window.sanityFetch;
    window.sanityFetch = query => fetchLive(query.replace(" && hidden != true", ""));
  });

  const polish = document.createElement("link");
  polish.rel = "stylesheet";
  polish.href = "polish.css";
  document.head.append(polish);
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "premium.css" }));

  // Home shows everything. Menu links open a sub-page: index.html filtered by CSS.
  const PAGES = { about: "About", books: "Books", stories: "Stories", essays: "Essays", updates: "Latest", contact: "Contact" };
  const slug = location.pathname.replace(/^\/|\/$/g, "");
  const page = PAGES[slug] ? slug : "home";
  document.body.dataset.page = page;
  document.querySelectorAll('.nav-links a[href^="#"], #menu a[href^="#"]').forEach(a => {
    const id = a.getAttribute("href").slice(1);
    if (id !== "home" && !PAGES[id]) return;
    a.href = id === "home" ? "/" : `/${id}`;
    a.dataset.nav = id;
    a.removeAttribute("data-section");
    if (id === page) a.classList.add("active");
  });
  const pageMeta = () => {
    if (page === "home") return;
    document.title = `${PAGES[page]} — Kumar Abhigyan`;
    const canonical = document.querySelector("link[rel=canonical]");
    if (canonical) canonical.href = `https://www.kumarabhigyan.ink/${page}`;
  };
  pageMeta();

  // Drop an unmatched quotation mark from the "currently working on" title.
  const fixTitle = () => {
    const title = document.querySelector(".teaser h3");
    if (title && title.textContent.split('"').length === 2) title.textContent = title.textContent.replace('"', "");
  };
  fixTitle();

  // Reading list of other authors' work. Editable at /admin/more.html.
  const CLASSICS = {
    essays: `Self-Reliance | Ralph Waldo Emerson | On trusting your own judgement. | https://www.gutenberg.org/ebooks/2944
Civil Disobedience | Henry David Thoreau | On conscience and refusing the state. | https://www.gutenberg.org/ebooks/71
The American Scholar | Ralph Waldo Emerson | A call to think independently. | https://www.gutenberg.org/ebooks/16643`,
    stories: `The Gift of the Magi | O. Henry | A young couple and two costly presents. | https://www.gutenberg.org/ebooks/7256
The Bet | Anton Chekhov | A wager that changes two lives. | https://www.gutenberg.org/ebooks/55283
The Cabuliwallah | Rabindranath Tagore | A little girl and a fruit seller from Kabul. | https://www.gutenberg.org/ebooks/33525`
  };
  const style = document.createElement("style");
  style.textContent = `
    .classics{margin-top:40px}.classics>h3{font-size:1.4rem}.classics>p{color:var(--slate);margin-bottom:20px}
    .classics h4{font:600 1.1rem 'Playfair Display',serif}
    #stories#stories:has(.classics):not([hidden]){display:block}
    #stories#stories:has(.classics):not([hidden])+.gold-divider{display:flex}
    #stories:not(:has(.essayBtn)) :is(.featured-story,.story-grid),.featured-essay:not(:has(*)){display:none}`;
  document.head.append(style);
  const make = (tag, text, className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
  // Home shows a preview of essays and stories with a link to the full page.
  if (page === "home") ["essays", "stories"].forEach(id => {
    const link = Object.assign(make("a", "View more", "btn secondary"), { href: `/${id}` });
    const wrap = make("div", "", "view-more");
    wrap.append(link);
    document.querySelector(`#${id} .container`)?.append(wrap);
  });
  function renderClassics(s = {}) {
    [["classicEssays", "essays"], ["classicStories", "stories"]].forEach(([key, id]) => {
      const container = document.querySelector(`#${id} .container`);
      if (!container) return;
      container.querySelector(".classics")?.remove();
      const rows = (s[key] || CLASSICS[id]).split("\n").map(line => line.split("|").map(part => part.trim()))
        .filter(row => row.length === 4 && row[3].startsWith("https://"));
      if (!rows.length) return;
      const block = make("div", "", "classics");
      const grid = make("div", "", "essay-grid");
      rows.forEach(([title, author, note, url]) => {
        const card = make("div", "", "essay-card");
        const link = Object.assign(make("a", "Read free", "btn secondary"), { href: url, target: "_blank", rel: "noopener noreferrer" });
        card.append(make("h4", title), make("p", `${author}. ${note}`), link);
        grid.append(card);
      });
      block.append(make("h3", "Classics worth reading"), make("p", "By other authors."), grid);
      container.insertBefore(block, container.querySelector(".view-more"));
    });
  }
  renderClassics();

  const form = document.getElementById("subscribeForm");
  let signupMessage = "";
  form?.addEventListener("submit", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const status = document.getElementById("subscribeStatus");
    const link = document.querySelector("#contact a[href^='mailto:']");
    const email = link ? link.getAttribute("href").slice(7) : "";
    if (status) status.textContent = signupMessage ||
      "Email signup isn’t active yet, so your address was not saved." +
      (email ? ` You can write to ${email} instead.` : "");
  });

  const labels = {
    "Read More": "readMoreLabel", "Read Less": "readLessLabel",
    "Latest Release": "latestReleaseLabel", "Read Demo": "readDemoLabel",
    "Buy": "buyLabel", "Buy Ebook": "buyEbookLabel",
    "Coming Soon": "comingSoonLabel", "Show More": "showMoreLabel",
    "View more": "viewMoreLabel", "Read": "readLabel", "Read free": "readFreeLabel", "Featured": "featuredLabel",
    "Read Featured Essay": "readEssayLabel", "Read Featured Story": "readStoryLabel",
    "Classics worth reading": "classicsHeading", "By other authors.": "classicsNote"
  };
  const sections = {
    hideStats: ".stats", hideNow: ".now", hideQuote: ".quote", hideTeaser: ".teaser",
    hideFeatured: "#featured", hideAbout: "#about", hideBooks: "#books",
    hideReach: ".achievements", hideStories: "#stories", hideEssays: "#essays",
    hideUpdates: "#updates", hideSubscribe: ".subscribe", hideContact: "#contact"
  };
  const navKeys = {
    home: "navHome", about: "navAbout", books: "navBooks", stories: "navStories",
    essays: "navEssays", updates: "navLatest", contact: "navContact"
  };

  function extras(s) {
    signupMessage = s.signupMessage || "";
    const input = form?.querySelector("input[type='email']");
    if (input && s.emailPlaceholder) input.placeholder = s.emailPlaceholder;
    if (s.titleSuffix) document.title = `${s.siteName || "Kumar Abhigyan"} — ${s.titleSuffix}`;
    pageMeta();
    Object.entries(navKeys).forEach(([id, key]) => {
      if (s[key]) document.querySelectorAll(`a[data-nav="${id}"]`).forEach(a => { a.textContent = s[key]; });
    });

    const now = document.getElementById("nowText");
    if (now && s.readingLabel) now.childNodes[0].textContent = `${s.readingLabel} `;
    if (now && s.writingLabel) now.childNodes[2].textContent = ` · ${s.writingLabel} `;

    Object.entries(sections).forEach(([key, selector]) => {
      const section = document.querySelector(selector);
      if (s[key] !== "yes" || !section) return;
      section.hidden = true;
      const divider = section.previousElementSibling;
      if (divider?.classList.contains("gold-divider")) divider.hidden = true;
      if (section.id) document.querySelectorAll(`a[data-nav="${section.id}"]`).forEach(a => { a.hidden = true; });
    });

    const map = new Map(Object.entries(labels).filter(([, key]) => s[key]).map(([text, key]) => [text, s[key]]));
    if (!map.size) return;
    const relabel = () => document.querySelectorAll("button, a.btn, span.read-time, .classics>h3, .classics>p").forEach(el => {
      if (el.textContent === el.dataset.label) return;
      const next = map.get(el.textContent.trim());
      if (next) { el.dataset.label = next; el.textContent = next; }
    });
    relabel();
    new MutationObserver(relabel).observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const original = window.applySiteSettings;
    if (typeof original !== "function") return;
    window.applySiteSettings = (raw = {}) => {
      // A blank field means "keep the text already on the page".
      const s = Object.fromEntries(Object.entries(raw).filter(([, v]) => String(v ?? "").trim() !== ""));
      original(s);
      fixTitle();
      extras(s);
      renderClassics(s);
    };
  });
})();

/* Loading skeletons and reliable book covers. */
(() => {
  const local = src => /^\/?[\w-]+\.(jpe?g|png)$/i.test(src) ? "/" + src.replace(/^\//, "") : "";
  if (document.body.dataset.page !== "home") document.getElementById("intro")?.remove();
  [[".books-grid", 4, "sk-cover"], [".featured-grid", 2, "sk-cover"], ["#aboutTimeline", 3, "sk-line"], ["#updatesFeed", 2, "sk-line"]]
    .forEach(([selector, count, kind]) => {
      const box = document.querySelector(selector);
      if (box) box.innerHTML = `<div class="sk ${kind}" aria-hidden="true"></div>`.repeat(count);
    });
  setTimeout(() => document.querySelectorAll(".sk").forEach(el => el.remove()), 12000);

  // Serve resized copies of the large cover files (configured in vercel.json).
  const resize = () => document.querySelectorAll("#books img, #featured img").forEach(img => {
    if (img.dataset.src !== undefined) return;
    img.dataset.src = img.getAttribute("src") || "";
    const path = local(img.dataset.src);
    if (path && !/^(localhost|127\.)/.test(location.hostname)) img.src = `/_vercel/image?url=${encodeURIComponent(path)}&w=640&q=75`;
  });
  // If a cover fails, try the original file, then show a title card.
  const tried = new WeakMap();
  document.addEventListener("error", event => {
    const img = event.target;
    if (img.tagName !== "IMG" || !img.closest("#books, #featured")) return;
    const seen = tried.get(img) || new Set();
    tried.set(img, seen.add(img.getAttribute("src")));
    const next = [img.dataset.src, /teenager/i.test(img.alt) && "/Teenager.jpg"]
      .find(src => src && !src.includes("placeholder") && !seen.has(src));
    if (next) img.src = next;
    else img.replaceWith(Object.assign(document.createElement("div"), { className: "cover-fallback", textContent: img.alt.replace(/ cover$/, "") }));
  }, true);

  document.addEventListener("DOMContentLoaded", () => {
    const original = window.safeAssetURL;
    if (typeof original === "function") window.safeAssetURL = value => original(local(String(value ?? "").trim()) || value);
    new MutationObserver(resize).observe(document.body, { childList: true, subtree: true });
  });
})();

/* Reading Mode library and book-style paragraphs. */
(() => {
  const reader = document.getElementById("readingMode");
  const content = reader?.querySelector(".reading-content");
  if (!content) return;
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&display=swap" }));
  const make = (tag, text = "", className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
  const library = make("div", "", "library");
  content.prepend(library);

  // Each line of the text becomes its own paragraph, as in a book.
  const typeset = () => content.querySelectorAll(".essay-full p:not(.essay-meta)").forEach(p => {
    if (!p.querySelector("br")) {
      if (/^[*•~\s—-]+$/.test(p.textContent)) p.classList.add("scene-break");
      return;
    }
    p.replaceWith(...p.innerHTML.split(/<br\s*\/?>/).filter(line => line.trim()).map(line => Object.assign(document.createElement("p"), { innerHTML: line.trim() })));
  });
  new MutationObserver(typeset).observe(content, { childList: true, subtree: true });

  const closePieces = () => {
    content.querySelector("#lib-open")?.remove();
    content.querySelectorAll(".essay-full").forEach(panel => panel.classList.remove("active"));
  };

  function openPiece(item) {
    closePieces();
    const panel = make("article", "", "essay-full active");
    panel.id = "lib-open";
    const minutes = Math.max(1, Math.round(String(item.body ?? "").trim().split(/\s+/).length / 200));
    panel.append(make("span", "← All writing", "backToEssays"), make("p", `${minutes} min read`, "essay-meta"), make("h2", item.title || "Untitled"));
    String(item.body ?? "").split(/\n+/).map(line => line.trim()).filter(Boolean).forEach(line => panel.append(make("p", line)));
    content.append(panel);
    reader.scrollTop = 0;
  }

  async function showLibrary() {
    closePieces();
    reader.scrollTop = 0;
    library.replaceChildren(make("p", "Loading…"));
    const items = await window.sanityFetch('*[_type in ["essay","shortStory"] && hidden != true] | order(order asc){_type,title,excerpt,body}');
    library.replaceChildren(make("h2", "Reading Room"));
    [["shortStory", "Short Stories"], ["essay", "Essays"]].forEach(([type, heading]) => {
      const list = items.filter(item => item._type === type);
      if (!list.length) return;
      library.append(make("h3", heading));
      list.forEach(item => {
        const row = make("button", "", "library-item");
        row.type = "button";
        row.append(make("strong", item.title || "Untitled"), make("span", item.excerpt || ""));
        row.addEventListener("click", () => openPiece(item));
        library.append(row);
      });
    });
    if (!items.length) library.append(make("p", "Nothing could be loaded. Close this and try again."));
  }

  document.getElementById("readingToggle")?.addEventListener("click", showLibrary);
  // Inside the library, Back returns to the list instead of closing the reader.
  document.addEventListener("click", event => {
    if (!event.target.closest?.("#lib-open .backToEssays")) return;
    event.stopPropagation();
    closePieces();
    reader.scrollTop = 0;
  }, true);
  // Opening a piece from a card on the page hides the library.
  document.addEventListener("click", event => {
    if (!event.target.closest?.(".essayBtn")) return;
    content.querySelector("#lib-open")?.remove();
    library.replaceChildren();
  }, true);
})();

/* Read buttons open each piece's own page (preview mode keeps the pop-up). */
document.addEventListener("click", event => {
  const button = event.target.closest?.(".essayBtn");
  if (!button || new URLSearchParams(location.search).has("preview")) return;
  const panel = document.getElementById(button.dataset.target);
  const slug = String(panel?.querySelector("h2")?.textContent ?? "").normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  if (!slug) return;
  event.stopPropagation();
  location.href = `/${panel.dataset.prefix === "story" ? "stories" : "essays"}/${encodeURIComponent(slug)}`;
}, true);
