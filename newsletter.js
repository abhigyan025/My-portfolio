/* No newsletter backend exists yet. Load before script.js so the old
   placeholder success message never runs. Remove once a real service is wired. */
(() => {
  const form = document.getElementById("subscribeForm");
  if (!form) return;
  form.addEventListener("submit", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const status = document.getElementById("subscribeStatus");
    if (!status) return;
    const link = document.querySelector("#contact a[href^='mailto:']");
    const email = link ? link.getAttribute("href").slice(7) : "";
    status.textContent = "Email signup isn’t active yet, so your address was not saved." +
      (email ? ` You can write to ${email} instead.` : "");
  });
})();
