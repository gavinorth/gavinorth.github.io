const motion = matchMedia("(prefers-reduced-motion: no-preference)");
function reveal(element, index = 0) {
  if (!motion.matches || !element.animate) return;
  element.animate(
    [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
    { duration: 320, easing: "cubic-bezier(.2,.75,.2,1)", delay: Math.min(index, 4) * 28, fill: "backwards" },
  );
}

﻿const header = document.querySelector("header");
const toggle = document.querySelector("#toggle");
header.classList.add("ready");
toggle.hidden = false;
function menu(open) {
  header.classList.toggle("open", open);
  document.querySelector("#menu").inert = !open && compact.matches;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}
const compact = matchMedia("(max-width: 760px)");
compact.addEventListener("change", () => menu(false));
menu(false);
toggle.onclick = () => menu(!header.classList.contains("open"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("open")) {
    menu(false);
    toggle.focus();
  }
});
for (const type of ["click", "focusin"]) {
  document.addEventListener(type, (event) => {
    if (!header.contains(event.target)) menu(false);
  });
}
window.onpageshow = () => menu(false);

const filters = document.querySelector(".filters");
if (filters) {
  const cards = [...document.querySelectorAll("[data-category]")];
  const preview = document.querySelector(".preview");
  const thumbnails = new Map();
  let activeCard;
  function preparePreviews() {
    if (compact.matches || thumbnails.size) return;
    for (const card of cards) {
      const cover = card.querySelector("img");
      const image = new Image();
      image.alt = "";
      image.fetchPriority = card === activeCard ? "high" : "auto";
      image.onload = () => {
        if (activeCard === card && preview.firstChild !== image) preview.replaceChildren(image);
      };
      image.onerror = () => {
        image.onerror = null;
        if (cover.dataset.preview) image.src = cover.src;
      };
      image.src = cover.dataset.preview || cover.src;
      thumbnails.set(card, image);
      image.decode?.().catch(() => {}); // onerror handles failed previews.
    }
    preview.replaceChildren(thumbnails.get(activeCard));
  }
  function select(card) {
    if (card === activeCard) return;
    activeCard = card;
    const image = thumbnails.get(card);
    if (image?.complete && image.naturalWidth) preview.replaceChildren(image);
    cards.forEach((item) => item.classList.toggle("selected", item === card));
  }
  for (const card of cards) {
    card.onmouseenter = card.onfocus = () => select(card);
  }
  select(cards[0]);
  preparePreviews();
  compact.addEventListener("change", preparePreviews);
  filters.hidden = false;
  filters.onclick = (event) => {
    const selected = event.target.closest("button");
    if (!selected || selected.matches('[aria-pressed="true"]')) return;
    const before = cards.map(card => card.hidden ? null : card.getBoundingClientRect().top);
    for (const button of filters.children) {
      button.setAttribute("aria-pressed", String(button === selected));
    }
    for (const card of cards) {
      card.hidden =
        selected !== filters.firstElementChild &&
        card.dataset.category !== selected.textContent;
    }
    select(cards.find((card) => !card.hidden));
    if (!motion.matches) return;
    const after = cards.map(card => card.getBoundingClientRect().top);
    cards.forEach((card, i) => {
      if (card.hidden || !card.animate) return;
      observer?.unobserve(card);
      if (before[i] === null) reveal(card, i);
      else card.animate(
        [{ transform: `translateY(${before[i] - after[i]}px)` }, { transform: "none" }],
        { duration: 260, easing: "cubic-bezier(.2,.75,.2,1)" },
      );
    });
  };
}
const copy = document.querySelector("#copy");
const copyStatus = document.querySelector("#copy-status");
let copyTimer;
if (copy) copy.hidden = !navigator.clipboard;
copy?.addEventListener("click", async () => {
  let state = "success";
  try {
    await navigator.clipboard.writeText(
      document.querySelector('a[href^="mailto:"]').textContent.trim(),
    );
  } catch {
    state = "error";
  }
  copy.dataset.state = state;
  copyStatus.textContent =
    state === "success" ? "Email address copied" : "Copy failed";
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    delete copy.dataset.state;
    copyStatus.textContent = "";
  }, 2400);
});

const form = document.querySelector("form");
form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  const status = form.querySelector("output");
  button.disabled = true;
  status.textContent = "Sending…";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error();
    form.reset();
    status.textContent = "Message sent. Thank you!";
  } catch {
    status.textContent = "Message not sent. Try again or contact me by email.";
  } finally {
    button.disabled = false;
  }
});
document.querySelector("#year").textContent = new Date().getFullYear();

// Keep content visible by default, including when scripting is unavailable.
const internalNavigation = window.navigation?.activation?.from?.url?.startsWith(location.origin + "/");
const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  let index = 0;
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    reveal(entry.target, index++);
  }
}) : null;
document.querySelectorAll(`
  .intro > :not(.actions), .actions a, .model, figcaption,
  .heading > :not(.filters), .filters button, .projects a, .shop a,
  main > h1, #tentang p, .tags span, #tentang .primary, .history h2, .history li,
  #kontak h1, #kontak p:not(.networks), #kontak a, #copy, form label, form button,
  footer > span, footer a
`).forEach(element => {
  if (internalNavigation && element.getBoundingClientRect().top < innerHeight) return;
  observer?.observe(element);
});
if (form) {
  const output = form.querySelector("output");
  new MutationObserver(() => reveal(output)).observe(output, { childList: true });
}

const detail = document.querySelector("#project-detail");
if (detail && detail.showModal) {
  const close = detail.querySelector("button");
  close.onclick = () => detail.close();
  detail.addEventListener("click", event => {
    if (event.target === detail) detail.close();
  });
  for (const card of document.querySelectorAll("[data-detail]")) {
    card.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const template = document.getElementById("detail-" + card.dataset.detail);
      detail.querySelector("img").src = card.querySelector("img").src;
      detail.querySelector("small").textContent = card.querySelector("p").textContent;
      detail.querySelector("h2").textContent = card.querySelector("h2").textContent.trim();
      detail.querySelector("#detail-body").replaceChildren(template.content.cloneNode(true));
      const link = detail.querySelector("a");
      link.href = card.href;
      link.target = card.target;
      link.rel = card.rel;
      link.textContent = template.dataset.label + " ↗";
      detail.showModal();
      detail.scrollTop = 0;
    });
  }
}


// Keep the marker on the current page when the pointer leaves the menu.
const nav = document.querySelector("#menu");
const currentLink = nav.querySelector("[aria-current]");
function positionMarker() {
  const target = nav.querySelector("a:focus-visible") || nav.querySelector("a:hover") || currentLink;
  if (!target || compact.matches) return;
  nav.style.setProperty("--marker-x", target.offsetLeft + "px");
  nav.style.setProperty("--marker-width", target.offsetWidth + "px");
}
for (const event of ["pointerover", "pointerleave", "focusin", "focusout"]) {
  nav.addEventListener(event, () => requestAnimationFrame(positionMarker));
}
new ResizeObserver(positionMarker).observe(nav);
positionMarker();
