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
    const original = window.applySiteSettings;
    if (typeof original !== "function") return;
    window.applySiteSettings = (raw = {}) => {
      // A blank field means "keep the text already on the page".
      const s = Object.fromEntries(Object.entries(raw).filter(([, v]) => String(v ?? "").trim() !== ""));
      original(s);
      fixTitle();
      extras(s);
    };
  });
})();
