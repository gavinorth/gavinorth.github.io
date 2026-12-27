// Apply the palette before the stylesheet loads to avoid a light flash.
(() => {
  const root = document.documentElement;
  const key = "gavinn-theme";
  let choice, button;
  try { choice = localStorage.getItem(key); } catch {}

  function apply() {
    const dark = choice !== "light";
    root.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = dark ? "#101218" : "#f7f6f1";
    if (button) {
      button.title = dark ? "Switch to light mode" : "Switch to dark mode";
      button.setAttribute("aria-label", button.title);
    }
  }
  apply();
  window.addEventListener("pageshow", apply);
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) {
      choice = event.newValue;
      apply();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    button = document.createElement("button");
    button.id = "theme";
    button.type = "button";
    button.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
      <path class="moon" d="M21 13A9 9 0 0 1 11 3a9.1 9.1 0 1 0 10 10Z"/>
      <g class="sun"><circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
    </svg>`;
    document.querySelector("#toggle").before(button);
    apply();
    button.onclick = () => {
      choice = root.dataset.theme === "dark" ? "light" : "dark";
      apply();
      try { localStorage.setItem(key, choice); } catch {}
    };
  });
})();
