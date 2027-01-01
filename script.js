/* =========================================================
   KUMAR ABHIGYAN — WEBSITE SCRIPT
   Sanity-powered content + editable site settings
   ========================================================= */

/* ------------------------- CONFIG ------------------------- */
const SANITY_PROJECT_ID = "zsm7toak";
const SANITY_DATASET = "production";
const SANITY_API = `https://${SANITY_PROJECT_ID}.api.sanity.io/v2024-01-01/data/query/${SANITY_DATASET}`;
const SETTINGS_ID = "siteSettings";

/* ---------------------- SMALL HELPERS --------------------- */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object || {}, key);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function safeWebURL(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
  } catch (_) {}
  return "";
}

function safeAssetURL(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(raw)) {
    if (/^\s*javascript:/i.test(raw)) return "";
    return raw;
  }
  return "";
}

function setText(selector, value, root = document) {
  const element = $(selector, root);
  if (element && value !== undefined && value !== null) {
    element.textContent = String(value);
  }
}

function setHTMLWithLineBreaks(element, value) {
  if (!element) return;
  element.innerHTML = escapeHTML(value).replace(/\r?\n/g, "<br>");
}

function setAnchorText(anchor, value) {
  if (!anchor) return;
  const label = String(value ?? "");
  const svg = anchor.querySelector("svg");
  anchor.replaceChildren();
  if (svg) anchor.appendChild(svg);
  if (label) anchor.appendChild(document.createTextNode(label));
}

function setAnchorURL(anchor, url, prefix = "") {
  if (!anchor) return;
  const safe = prefix === "mailto:" ? String(url ?? "").trim() : safeWebURL(url);
  if (!safe) {
    anchor.hidden = true;
    anchor.removeAttribute("href");
    return;
  }
  anchor.hidden = false;
  anchor.href = prefix ? `${prefix}${safe}` : safe;
}

async function sanityFetch(query) {
  try {
    const response = await fetch(`${SANITY_API}?query=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error(`Sanity returned ${response.status}`);
    const data = await response.json();
    return data.result ?? [];
  } catch (error) {
    console.warn("Sanity fetch failed:", error);
    return Object.assign([], { failed: true });
  }
}

// True when loading failed but the server already put this content on the page.
const keepServerCopy = (result, box) => Boolean(result.failed && box?.querySelector("[data-ssr]"));
const isPreview = new URLSearchParams(location.search).has("preview");
const slugify = title => String(title ?? "").normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");

/* ---------------- INTRO + HERO NAME ANIMATION ------------ */
window.setTimeout(() => $("#intro")?.classList.add("hide"), 2400);

function animateHeroName() {
  const heroName = $(".hero-name");
  if (!heroName) return;
  const words = heroName.textContent.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  heroName.innerHTML = words.map((word, index) =>
    `<span class="word"><span style="animation-delay:${0.5 + index * 0.18}s">${escapeHTML(word)}</span></span>`
  ).join(" ");
}

/* ---------------------- MOBILE MENU ----------------------- */
const menuBtn = $("#menuBtn");
const menu = $("#menu");
const menuOverlay = $("#menuOverlay");

function openMenu() {
  menu?.classList.add("open");
  menuOverlay?.classList.add("open");
  menuBtn?.classList.add("active");
  menuBtn?.setAttribute("aria-expanded", "true");
}

function closeMenu() {
  menu?.classList.remove("open");
  menuOverlay?.classList.remove("open");
  menuBtn?.classList.remove("active");
  menuBtn?.setAttribute("aria-expanded", "false");
}

menuBtn?.addEventListener("click", () => {
  menu?.classList.contains("open") ? closeMenu() : openMenu();
});
menuOverlay?.addEventListener("click", closeMenu);
menu?.querySelectorAll("a").forEach(anchor => anchor.addEventListener("click", closeMenu));

/* ------------------------- DARK MODE ---------------------- */
const darkToggle = $("#darkToggle");
darkToggle?.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  darkToggle.textContent = document.body.classList.contains("dark") ? "Light Mode" : "Dark Mode";
  closeMenu();
});

/* --------------------- ABOUT READ MORE -------------------- */
const aboutBtn = $("#aboutBtn");
const aboutMore = $("#about-more");
if (aboutBtn && aboutMore) {
  aboutBtn.addEventListener("click", () => {
    const isOpen = aboutMore.classList.toggle("open");
    aboutBtn.textContent = isOpen ? "Read Less" : "Read More";
  });
}

/* ----------------------- SCROLL REVEAL -------------------- */
let revealObserver = null;
if ("IntersectionObserver" in window) {
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
}

function observeReveals(root = document) {
  if (!revealObserver) {
    root.querySelectorAll(".reveal").forEach(element => element.classList.add("show"));
    return;
  }
  root.querySelectorAll(".reveal").forEach(element => revealObserver.observe(element));
}
observeReveals();

/* --------------------- ACTIVE NAV ON SCROLL --------------- */
const navLinks = $$(".nav-links a[data-section]");
const sections = $$("main section[id]");
if ("IntersectionObserver" in window && navLinks.length && sections.length) {
  const activeNavObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(anchor => {
        anchor.classList.toggle("active", anchor.dataset.section === entry.target.id);
      });
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(section => activeNavObserver.observe(section));
}

/* ---------------------- PAGE PROGRESS BAR ----------------- */
const pageProgress = $("#pageProgress");
window.addEventListener("scroll", () => {
  if (!pageProgress) return;
  const total = document.documentElement.scrollHeight - window.innerHeight;
  const percentage = total > 0 ? (window.scrollY / total) * 100 : 0;
  pageProgress.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
}, { passive: true });

/* ------------------------- DEMO MODAL --------------------- */
const demoModal = $("#demoModal");
const demoFrame = $("#demoFrame");
const closeDemoButton = $("#closeDemo");

function closeDemo() {
  demoModal?.classList.remove("open");
  if (demoFrame) demoFrame.src = "";
}

document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target : null;
  const demoButton = target?.closest(".demoBtn");
  if (!demoButton || !demoModal || !demoFrame) return;
  const demoURL = safeWebURL(demoButton.dataset.demo);
  if (!demoURL) return;
  demoFrame.src = demoURL;
  demoModal.classList.add("open");
});
closeDemoButton?.addEventListener("click", closeDemo);
closeDemoButton?.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") closeDemo();
});

/* ------------------------- READING MODE ------------------- */
const readingMode = $("#readingMode");
const readingToggle = $("#readingToggle");
const closeReadingButton = $("#closeReading");
const progressBar = $("#progressBar");
const readingContent = $(".reading-content");

function openEssay(targetId) {
  if (!readingMode) return;
  $$(".essay-full").forEach(panel => panel.classList.remove("active"));
  const target = document.getElementById(targetId);
  if (target) target.classList.add("active");
  readingMode.classList.add("open");
  readingMode.scrollTop = 0;
  if (progressBar) progressBar.style.width = "0%";
  document.body.style.overflow = "hidden";
}

function closeReadingMode() {
  readingMode?.classList.remove("open");
  document.body.style.overflow = "";
}

document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target : null;
  const essayButton = target?.closest(".essayBtn");
  // Read links open the piece's own page; preview mode shows hidden pieces in the pop-up.
  if (essayButton?.dataset.target && isPreview) {
    event.preventDefault();
    openEssay(essayButton.dataset.target);
  }
  if (target?.closest(".backToEssays")) closeReadingMode();
});

readingToggle?.addEventListener("click", () => {
  readingMode?.classList.add("open");
  closeMenu();
});
closeReadingButton?.addEventListener("click", closeReadingMode);
closeReadingButton?.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") closeReadingMode();
});

readingMode?.addEventListener("scroll", () => {
  const scrollableDistance = readingMode.scrollHeight - readingMode.clientHeight;
  const percentage = scrollableDistance > 0 ? (readingMode.scrollTop / scrollableDistance) * 100 : 0;
  if (progressBar) progressBar.style.width = `${percentage}%`;
}, { passive: true });

/* ---------------------- READING CONTROLS ------------------ */
$("#fontSmall")?.addEventListener("click", () => {
  $$(".essay-full").forEach(panel => {
    panel.classList.remove("font-large");
    panel.classList.add("font-small");
  });
});

$("#fontLarge")?.addEventListener("click", () => {
  $$(".essay-full").forEach(panel => {
    panel.classList.remove("font-small");
    panel.classList.add("font-large");
  });
});

const focusButton = $("#focusMode");
focusButton?.addEventListener("click", () => {
  readingMode?.classList.toggle("focus-mode");
  if (readingMode && focusButton) {
    focusButton.textContent = readingMode.classList.contains("focus-mode") ? "Exit Focus" : "Focus";
  }
});

/* ------------------- SUBSCRIBE FORM PLACEHOLDER ------------ */
const subscribeForm = $("#subscribeForm");
if (subscribeForm) {
  subscribeForm.addEventListener("submit", event => {
    event.preventDefault();
    const status = $("#subscribeStatus");
    if (status) {
      status.textContent = "✅ Email registered! I'll let you know when something new drops.";
      status.style.color = "var(--gold)";
    }
    subscribeForm.reset();
  });
}

/* ---------------------- EDITABLE SETTINGS ----------------- */
function applySiteSettings(settings = {}) {
  const s = settings;
  const siteName = s.siteName;

  // The server writes the title and meta tags; only visible names change here.
  if (siteName !== undefined && siteName !== null) {
    setText("#intro-name", siteName);
    setText(".logo", siteName);
    setText(".footer-name", s.footerName ?? siteName);
    setText(".hero-name", siteName);
  }
  if (s.footerName !== undefined) setText(".footer-name", s.footerName);

  // Intro and hero.
  setText(".intro-tagline", s.introTagline);
  setText(".hero-eyebrow", s.heroEyebrow);
  setText(".hero-roles", s.heroRoles);
  setText(".hero-sub", s.heroSubtitle);
  if (s.heroQuote !== undefined) setHTMLWithLineBreaks($(".quote .container p"), s.heroQuote);
  if (s.writingSince !== undefined) {
    const stats = $$(".stats-row .stat");
    const writingStat = stats[3];
    if (writingStat) {
      const number = $("strong", writingStat);
      const label = $("span", writingStat);
      if (number) number.textContent = String(s.writingSince);
      if (label) label.textContent = "Writing Since";
    }
  }

  // Right now + currently working on.
  setText(".now-label", s.nowLabel);
  if (hasOwn(s, "currentlyReading") || hasOwn(s, "currentlyWriting")) {
    const now = $("#nowText");
    if (now) {
      const currentReading = hasOwn(s, "currentlyReading") ? String(s.currentlyReading ?? "") : "";
      const currentWriting = hasOwn(s, "currentlyWriting") ? String(s.currentlyWriting ?? "") : "";
      now.replaceChildren();
      now.append("Reading: ");
      const readingEm = document.createElement("em");
      readingEm.textContent = currentReading || "—";
      now.append(readingEm, " · Writing: ");
      const writingEm = document.createElement("em");
      writingEm.textContent = currentWriting || "—";
      now.append(writingEm);
    }
  }
  setText(".teaser .container > p", s.currentlyWorkingLabel);
  setText(".teaser .container > h2", s.currentlyWorkingProject);

  // About section.
  setText("#about .section-title", s.aboutHeading);
  const aboutOpeners = $$("#about .about-opener");
  if (s.aboutIntroOne !== undefined && aboutOpeners[0]) aboutOpeners[0].textContent = String(s.aboutIntroOne);
  if (s.aboutIntroTwo !== undefined && aboutOpeners[1]) aboutOpeners[1].textContent = String(s.aboutIntroTwo);
  const aboutQuotes = $$("#about .about-pull-quote");
  if (s.aboutQuoteOne !== undefined && aboutQuotes[0]) aboutQuotes[0].textContent = String(s.aboutQuoteOne);
  if (s.aboutQuoteTwo !== undefined && aboutQuotes[1]) aboutQuotes[1].textContent = String(s.aboutQuoteTwo);
  setText(".timeline-intro", s.timelineIntro);
  if (s.aboutLongText !== undefined && $("#about-more")) {
    const container = $("#about-more");
    container.replaceChildren();
    String(s.aboutLongText ?? "").split(/\n\s*\n/).map(text => text.trim()).filter(Boolean).forEach(paragraph => {
      const p = document.createElement("p");
      p.textContent = paragraph;
      container.appendChild(p);
    });
  }

  // Section headings and subscribe copy.
  const headingMap = {
    booksHeading: "#books .section-title",
    storiesHeading: "#stories .section-title",
    essaysHeading: "#essays .section-title",
    updatesHeading: "#updates .section-title",
    subscribeHeading: ".subscribe .section-title",
    contactHeading: "#contact .section-title"
  };
  Object.entries(headingMap).forEach(([key, selector]) => setText(selector, s[key]));

  const subscribeSection = $(".subscribe .container");
  const subscribeDescription = subscribeSection?.querySelector(":scope > p");
  if (subscribeDescription && s.subscribeDescription !== undefined) {
    subscribeDescription.textContent = String(s.subscribeDescription);
  }
  const subscribeButton = $("#subscribeForm button[type='submit']");
  if (subscribeButton && s.subscribeButtonLabel !== undefined) {
    subscribeButton.textContent = String(s.subscribeButtonLabel);
  }
  const contactDescription = $("#contact .container > p");
  if (contactDescription && s.contactDescription !== undefined) {
    contactDescription.textContent = String(s.contactDescription);
  }

  // Stats labels and reach figures.
  const statLabels = $$(".stats-row .stat span");
  if (s.statBooksLabel !== undefined && statLabels[0]) statLabels[0].textContent = String(s.statBooksLabel);
  if (s.statEssaysLabel !== undefined && statLabels[1]) statLabels[1].textContent = String(s.statEssaysLabel);
  if (s.statStoriesLabel !== undefined && statLabels[2]) statLabels[2].textContent = String(s.statStoriesLabel);
  setText(".achievements-label", s.reachLabel);
  setText("#statFollowers", s.followers);
  setText("#statSales", s.salesLastMonth);
  const achievementLabels = $$(".achievements-row .achievement span");
  if (s.followersLabel !== undefined && achievementLabels[0]) achievementLabels[0].textContent = String(s.followersLabel);
  if (s.salesLabel !== undefined && achievementLabels[1]) achievementLabels[1].textContent = String(s.salesLabel);

  // Navigation labels.
  const navLabels = {
    home: s.navHome,
    about: s.navAbout,
    books: s.navBooks,
    stories: s.navStories,
    essays: s.navEssays,
    updates: s.navLatest,
    contact: s.navContact
  };
  Object.entries(navLabels).forEach(([sectionId, label]) => {
    if (label === undefined || label === null) return;
    $$(`a[href="#${sectionId}"]`).forEach(anchor => {
      anchor.textContent = String(label);
    });
  });

  // Contact details and social profile links.
  const contactEmail = s.contactEmail;
  if (contactEmail !== undefined) {
    const contactEmailAnchor = $("#contact a[href^='mailto:']");
    const footerEmailAnchor = $("footer .footer-links a[href^='mailto:']");
    setAnchorURL(contactEmailAnchor, contactEmail, "mailto:");
    setAnchorURL(footerEmailAnchor, contactEmail, "mailto:");
    if (contactEmailAnchor) setAnchorText(contactEmailAnchor, contactEmail);
  }

  if (s.instagramUrl !== undefined) {
    const contactInstagram = $("#contact a[href*='instagram.com']");
    const footerInstagram = $("footer .footer-links a[href*='instagram.com']");
    setAnchorURL(contactInstagram, s.instagramUrl);
    setAnchorURL(footerInstagram, s.instagramUrl);
    if (contactInstagram && s.instagramLabel !== undefined) setAnchorText(contactInstagram, s.instagramLabel);
  }
  if (s.linkedinUrl !== undefined) {
    const contactLinkedIn = $("#contact a[href*='linkedin.com']");
    const footerLinkedIn = $("footer .footer-links a[href*='linkedin.com']");
    setAnchorURL(contactLinkedIn, s.linkedinUrl);
    setAnchorURL(footerLinkedIn, s.linkedinUrl);
    if (contactLinkedIn && s.linkedinLabel !== undefined) setAnchorText(contactLinkedIn, s.linkedinLabel);
  }

  // Footer labels and text.
  setText(".footer-tagline", s.footerTagline);
  const footerLinks = $$("footer .footer-links a");
  const emailFooter = footerLinks.find(anchor => anchor.href.startsWith("mailto:"));
  const instagramFooter = footerLinks.find(anchor => anchor.href.includes("instagram.com"));
  const linkedinFooter = footerLinks.find(anchor => anchor.href.includes("linkedin.com"));
  const backToTopFooter = footerLinks.find(anchor => anchor.getAttribute("href") === "#home");
  if (emailFooter && s.footerEmailLabel !== undefined) emailFooter.textContent = String(s.footerEmailLabel);
  if (instagramFooter && s.footerInstagramLabel !== undefined) instagramFooter.textContent = String(s.footerInstagramLabel);
  if (linkedinFooter && s.footerLinkedinLabel !== undefined) linkedinFooter.textContent = String(s.footerLinkedinLabel);
  if (backToTopFooter && s.footerBackToTopLabel !== undefined) backToTopFooter.textContent = String(s.footerBackToTopLabel);

  const copyright = $("footer .footer-bottom p:first-child");
  if (copyright && s.copyrightText !== undefined) copyright.textContent = String(s.copyrightText);
  setText("#easter", s.footerQuote);

  animateHeroName();
}

async function loadSettings() {
  const documents = await sanityFetch(`*[_id == "${SETTINGS_ID}"][0]`);
  const settings = Array.isArray(documents) ? documents[0] : documents;
  if (settings && typeof settings === "object") applySiteSettings(settings);
}

/* ------------- CONTENT LISTS: ESSAYS + STORIES ------------ */
function makeReadingPanel(item, id, prefix) {
  if (!readingContent) return;
  const panel = document.createElement("article");
  panel.id = id;
  panel.className = "essay-full";
  panel.dataset.prefix = prefix;

  const words = String(item.body ?? "").trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const paragraphs = String(item.body ?? "").split(/\n\s*\n/).map(part => part.trim()).filter(Boolean);
  const bodyHTML = paragraphs.map(paragraph => `<p>${escapeHTML(paragraph).replace(/\n/g, "<br>")}</p>`).join("");
  const title = String(item.title || "Untitled");
  const encodedTitle = encodeURIComponent(title);

  panel.innerHTML = `
    <span class="backToEssays">&larr; Back</span>
    <p class="essay-meta"><span class="read-time">${minutes} min read</span></p>
    <h2>${escapeHTML(title)}</h2>
    ${bodyHTML}
    <div class="share-row">
      <a class="btn secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodedTitle}">Share on WhatsApp</a>
      <a class="btn secondary" target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=${encodedTitle}">Share on X</a>
    </div>`;
  readingContent.appendChild(panel);
}

function renderContentList({ items, gridSelector, featuredWrapSelector, featuredLabel, featuredBtnLabel, idPrefix, showMoreId }) {
  const grid = $(gridSelector);
  const featuredWrap = $(featuredWrapSelector);
  if (!grid || !readingContent || keepServerCopy(items, grid.closest("section"))) return;

  $$(`.essay-full[data-prefix="${idPrefix}"]`).forEach(panel => panel.remove());

  if (!items.length) {
    grid.innerHTML = `<p style="color:var(--slate)">Nothing here yet.</p>`;
    if (featuredWrap) featuredWrap.replaceChildren();
    return;
  }

  const featured = items.find(item => item.featured) || items[0];
  const remaining = items.filter(item => item !== featured);
  const pageLink = item => `/${idPrefix === "story" ? "stories" : "essays"}/${encodeURIComponent(slugify(item.title))}`;
  const readLink = (item, id, style, label) =>
    `<a class="btn ${style} essayBtn" href="${pageLink(item)}" data-target="${id}">${escapeHTML(label)}</a>`;

  if (featuredWrap) {
    const featuredId = `${idPrefix}-featured`;
    featuredWrap.innerHTML = `
      <span class="read-time">${escapeHTML(featuredLabel)}</span>
      <h3>${escapeHTML(featured.title || "Untitled")}</h3>
      <p>${escapeHTML(featured.excerpt || "")}</p>
      <div style="margin-top:24px">
        ${readLink(featured, featuredId, "primary", featuredBtnLabel)}
      </div>`;
    if (isPreview) makeReadingPanel(featured, featuredId, idPrefix);
  }

  grid.replaceChildren();

  function cardHTML(item, id, extra) {
    const words = String(item.body ?? "").trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));
    return `
      <article class="essay-card"${extra ? " hidden" : ""}>
        <span class="read-time">${minutes} min read</span>
        <h3>${escapeHTML(item.title || "Untitled")}</h3>
        <p>${escapeHTML(item.excerpt || "")}</p>
        ${readLink(item, id, "secondary", "Read")}
      </article>`;
  }

  // Every card is on the page so its link can be found; Show More only reveals them.
  remaining.forEach((item, index) => {
    const id = `${idPrefix}-${index}`;
    grid.insertAdjacentHTML("beforeend", cardHTML(item, id, index >= 3));
    if (isPreview) makeReadingPanel(item, id, idPrefix);
  });

  if (remaining.length > 3) {
    grid.insertAdjacentHTML("beforeend", `<div class="show-more-wrap"><button type="button" class="btn secondary" id="${showMoreId}">Show More</button></div>`);
    document.getElementById(showMoreId)?.addEventListener("click", event => {
      $$(".essay-card[hidden]", grid).forEach(card => { card.hidden = false; });
      event.currentTarget.closest(".show-more-wrap")?.remove();
    });
  }
}

/* ----------------------- ESSAYS + STORIES ----------------- */
let bookCount = null;
let essayCount = null;
let storyCount = null;

function formatSoftCount(number) {
  if (number === null) return null;
  return number > 1 ? `${number - 1}+` : String(number);
}

function updateCounts() {
  const books = $("#statBooksCount");
  const essays = $("#statEssaysCount");
  const stories = $("#statStoriesCount");
  if (books && bookCount !== null) books.textContent = String(bookCount);
  if (essays && essayCount !== null) essays.textContent = formatSoftCount(essayCount);
  if (stories && storyCount !== null) stories.textContent = formatSoftCount(storyCount);
}

async function loadEssays() {
  const essays = await sanityFetch('*[_type == "essay" && hidden != true] | order(order asc)');
  renderContentList({
    items: essays,
    gridSelector: "#essays .essay-grid",
    featuredWrapSelector: "#essays .featured-essay",
    featuredLabel: "Featured",
    featuredBtnLabel: "Read Featured Essay",
    idPrefix: "essay",
    showMoreId: "essayShowMore"
  });
  essayCount = essays.length;
  updateCounts();
}

async function loadStories() {
  const stories = await sanityFetch('*[_type == "shortStory" && hidden != true] | order(order asc)');
  renderContentList({
    items: stories,
    gridSelector: "#stories .story-grid",
    featuredWrapSelector: "#stories .featured-story",
    featuredLabel: "Featured",
    featuredBtnLabel: "Read Featured Story",
    idPrefix: "story",
    showMoreId: "storyShowMore"
  });
  storyCount = stories.length;
  updateCounts();
}

/* -------------------------- UPDATES ----------------------- */
async function loadUpdates() {
  const updates = await sanityFetch('*[_type == "update" && hidden != true] | order(date desc)');
  const feed = $("#updatesFeed");
  if (!feed || keepServerCopy(updates, feed)) return;

  if (!updates.length) {
    feed.innerHTML = `<p style="color:var(--slate);padding:24px 0">No updates yet — check back soon.</p>`;
    return;
  }

  feed.innerHTML = updates.map(update => {
    const date = update.date
      ? new Date(update.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "";
    return `
      <div class="update-item">
        <div class="update-date">${escapeHTML(date)}</div>
        <div class="update-text">${escapeHTML(update.text || "")}</div>
      </div>`;
  }).join("");
}

/* --------------------------- BOOKS ------------------------ */
async function loadBooks() {
  const books = await sanityFetch('*[_type == "book" && hidden != true] | order(order asc)');
  const grid = $(".books-grid");
  const featuredWrap = $(".featured-grid");
  if (!grid || keepServerCopy(books, grid)) return;

  grid.replaceChildren();
  if (!books.length) {
    grid.innerHTML = `<p style="color:var(--slate)">No books yet.</p>`;
    if (featuredWrap) featuredWrap.replaceChildren();
    bookCount = 0;
    updateCounts();
    return;
  }

  // Same rule as the server: a coming-soon book has a page once it has a long description.
  const bookLink = (book, inner) => slugify(book.title) && (!book.comingSoon || book.description)
    ? `<a href="/books/${encodeURIComponent(slugify(book.title))}">${inner}</a>` : inner;
  const coverAlt = book => `Cover of ${escapeHTML(book.title || "Book")} by Kumar Abhigyan`;

  const featured = books.find(book => book.featured) || books[0];
  if (featuredWrap) {
    const coverURL = safeAssetURL(featured.coverUrl) || "placeholder.jpg";
    const demoURL = safeWebURL(featured.demoLink);
    const buyURL = safeWebURL(featured.buyLink);
    featuredWrap.innerHTML = `
      <img src="${escapeHTML(coverURL)}" alt="${coverAlt(featured)}" loading="lazy">
      <div class="featured-content">
        <span class="read-time">Latest Release</span>
        <h2>${bookLink(featured, escapeHTML(featured.title || "Untitled"))}</h2>
        <p>${escapeHTML(featured.tagline || "")}</p>
        <div class="btns">
          ${demoURL ? `<button class="btn primary demoBtn" type="button" data-demo="${escapeHTML(demoURL)}">Read Demo</button>` : ""}
          ${buyURL ? `<a class="btn secondary" href="${escapeHTML(buyURL)}" target="_blank" rel="noopener noreferrer">Buy Ebook</a>` : ""}
        </div>
      </div>`;
  }

  books.forEach((book, index) => {
    const coverURL = safeAssetURL(book.coverUrl) || "placeholder.jpg";
    const demoURL = safeWebURL(book.demoLink);
    const buyURL = safeWebURL(book.buyLink);
    const article = document.createElement("article");
    article.className = "book";
    article.innerHTML = `
      <span class="book-index">${String(index + 1).padStart(2, "0")}</span>
      <div class="book-cover-wrap">
        ${bookLink(book, `<img src="${escapeHTML(coverURL)}" alt="${coverAlt(book)}" loading="lazy">`)}
      </div>
      <h3>${bookLink(book, escapeHTML(book.title || "Untitled"))}</h3>
      <p class="book-excerpt">${escapeHTML(book.tagline || "")}</p>
      ${book.comingSoon
        ? `<span class="read-time">Coming Soon</span>`
        : `<div class="btns">
            ${demoURL ? `<button class="btn primary demoBtn" type="button" data-demo="${escapeHTML(demoURL)}">Read Demo</button>` : ""}
            ${buyURL ? `<a class="btn secondary" href="${escapeHTML(buyURL)}" target="_blank" rel="noopener noreferrer">Buy</a>` : ""}
           </div>`}`;
    grid.appendChild(article);
  });

  bookCount = books.length;
  updateCounts();
}

/* ---------------------- ABOUT TIMELINE -------------------- */
async function loadAboutTimeline() {
  const tiles = await sanityFetch('*[_type == "aboutTile" && hidden != true] | order(order asc)');
  const wrap = $("#aboutTimeline");
  const panel = $("#timelineAnswer");
  if (!wrap) return;

  if (!tiles.length) {
    wrap.innerHTML = `<p style="color:var(--slate)">More coming soon.</p>`;
    if (panel) panel.classList.remove("open");
    return;
  }

  wrap.innerHTML = tiles.map((tile, index) => `
    <span class="timeline-stop" data-index="${index}">
      <button type="button" class="timeline-tile" data-index="${index}" aria-expanded="false">
        ${escapeHTML(tile.question || "")}
      </button>
    </span>`).join("");

  wrap.querySelectorAll(".timeline-tile").forEach(button => {
    button.addEventListener("click", () => {
      if (!panel) return;
      const index = Number(button.dataset.index);
      const tile = tiles[index];
      const stop = button.closest(".timeline-stop");
      const wasActive = stop?.classList.contains("active");

      wrap.querySelectorAll(".timeline-stop").forEach(item => item.classList.remove("active"));
      wrap.querySelectorAll(".timeline-tile").forEach(item => item.setAttribute("aria-expanded", "false"));

      if (wasActive) {
        panel.classList.remove("open");
        panel.replaceChildren();
        return;
      }

      stop?.classList.add("active");
      button.setAttribute("aria-expanded", "true");
      panel.replaceChildren();
      String(tile?.full ?? "").split(/\n\s*\n/).map(text => text.trim()).filter(Boolean).forEach(paragraph => {
        const p = document.createElement("p");
        p.textContent = paragraph;
        panel.appendChild(p);
      });
      panel.classList.add("open");
    });
  });
}

/* --------------------- GLOBAL KEYBOARD SHORTCUTS ----------- */
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeMenu();
    closeDemo();
    closeReadingMode();
  }
});

/* ------------------------ LOAD EVERYTHING ----------------- */
async function loadWebsite() {
  // Settings are applied first so the site renders with the edited copy.
  await loadSettings();
  await Promise.all([
    loadBooks(),
    loadStories(),
    loadEssays(),
    loadUpdates(),
    loadAboutTimeline()
  ]);
  observeReveals();
}

loadWebsite().catch(error => {
  console.error("Website content failed to load:", error);
});
