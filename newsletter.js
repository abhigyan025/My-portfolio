/* Site add-ons. Loaded before script.js (file name kept so index.html is unchanged). */
(() => {
  const polish = document.createElement("link");
  polish.rel = "stylesheet";
  polish.href = "polish.css";
  document.head.append(polish);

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
    body:has(#stories .classics) a[href="#stories"][href]:not([hidden]){display:revert !important}
    #stories:not(:has(.essayBtn)) :is(.featured-story,.story-grid),.featured-essay:not(:has(*)){display:none}`;
  document.head.append(style);
  const make = (tag, text, className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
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
      container.append(block);
    });
  }
  renderClassics();

  // Skeletons while content loads.
  const bar = width => `<div class="sk" style="height:14px;width:${width};margin:10px 0"></div>`;
  const card = `<div class="sk-item"><div class="sk sk-cover"></div>${bar("80%")}${bar("55%")}</div>`;
  const put = (selector, html) => { const el = document.querySelector(selector); if (el) el.innerHTML = html; };
  put(".books-grid", card.repeat(4));
  put(".featured-grid", `<div class="sk sk-cover"></div><div>${bar("40%")}${bar("85%")}${bar("65%")}</div>`);
  put("#aboutTimeline", bar("70%") + bar("50%"));
  put("#essays .featured-essay", bar("30%") + bar("70%") + bar("55%"));
  const clearSkeletons = selector => document.querySelectorAll(selector).forEach(el => el.remove());
  const booksGrid = document.querySelector(".books-grid");
  if (booksGrid) new MutationObserver(() => {
    if (!booksGrid.querySelector(".sk")) setTimeout(() => clearSkeletons(".featured-grid .sk, .featured-grid > div:has(.sk)"), 0);
  }).observe(booksGrid, { childList: true });
  setTimeout(() => clearSkeletons(".sk-item, .sk"), 10000);

  // Broken cover: try the repo's own image for that title, then a plain title cover.
  const COVERS = [[/moonrise/i, "/Moonrise.jpg"], [/illusion/i, "/Illusion.jpg"], [/threads/i, "/Threads.jpg"],
    [/teenager/i, "/Teenager.jpg"], [/i can/i, "/ICanForIAm.jpg"]];
  document.addEventListener("error", event => {
    const img = event.target;
    if (img.tagName !== "IMG" || !img.closest(".books-grid, .featured-grid")) return;
    const title = img.alt.replace(/ cover$/, "");
    const local = COVERS.find(([pattern]) => pattern.test(title));
    if (local && !img.dataset.retried) { img.dataset.retried = "1"; img.src = local[1]; return; }
    img.replaceWith(Object.assign(document.createElement("div"), { className: "cover-fallback", textContent: title }));
  }, true);

  // Short intro, shown once per visit.
  const intro = document.getElementById("intro");
  let seen = false;
  try { seen = sessionStorage.getItem("introSeen"); sessionStorage.setItem("introSeen", "1"); } catch (_) {}
  if (intro) { if (seen) intro.remove(); else setTimeout(() => intro.classList.add("hide"), 1500); }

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
    "Coming Soon": "comingSoonLabel", "Show More": "showMoreLabel"
  };
  const sections = {
    hideStats: ".stats", hideNow: ".now", hideQuote: ".quote", hideTeaser: ".teaser",
    hideFeatured: "#featured", hideAbout: "#about", hideBooks: "#books",
    hideReach: ".achievements", hideStories: "#stories", hideEssays: "#essays",
    hideUpdates: "#updates", hideSubscribe: ".subscribe", hideContact: "#contact"
  };

  function extras(s) {
    signupMessage = s.signupMessage || "";
    const input = form?.querySelector("input[type='email']");
    if (input && s.emailPlaceholder) input.placeholder = s.emailPlaceholder;
    if (s.titleSuffix) document.title = `${s.siteName || "Kumar Abhigyan"} — ${s.titleSuffix}`;

    const now = document.getElementById("nowText");
    if (now && s.readingLabel) now.childNodes[0].textContent = `${s.readingLabel} `;
    if (now && s.writingLabel) now.childNodes[2].textContent = ` · ${s.writingLabel} `;

    Object.entries(sections).forEach(([key, selector]) => {
      const section = document.querySelector(selector);
      if (s[key] !== "yes" || !section) return;
      section.hidden = true;
      const divider = section.previousElementSibling;
      if (divider?.classList.contains("gold-divider")) divider.hidden = true;
      if (section.id) document.querySelectorAll(`a[href="#${section.id}"]`).forEach(a => { a.hidden = true; });
    });

    const map = new Map(Object.entries(labels).filter(([, key]) => s[key]).map(([text, key]) => [text, s[key]]));
    if (!map.size) return;
    const relabel = () => document.querySelectorAll("button, a.btn, span.read-time").forEach(el => {
      if (el.textContent === el.dataset.label) return;
      const next = map.get(el.textContent.trim());
      if (next) { el.dataset.label = next; el.textContent = next; }
    });
    relabel();
    new MutationObserver(relabel).observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Re-animating the name after load made it vanish and reappear.
    window.animateHeroName = () => {};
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
