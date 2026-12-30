const root = document.documentElement;
const tone = document.querySelector("#tone");
const accent = document.querySelector("#accent");
const messageInput = document.querySelector("#message");
const status = document.querySelector("#status");
const pages = document.querySelectorAll(".page");
const navButtons = document.querySelectorAll("nav [data-page]");

function readStorage(key, fallback = "") {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function applyTheme() {
  const t = Number(tone.value);
  const bg = Math.round(255 * (1 - t / 100));
  const dark = bg < 128;
  const panel = dark
    ? Math.min(255, bg + 18)
    : Math.max(0, bg - 18);

  root.style.setProperty("--bg", `rgb(${bg}, ${bg}, ${bg})`);
  root.style.setProperty("--panel", `rgb(${panel}, ${panel}, ${panel})`);
  root.style.setProperty("--fg", dark ? "#ffffff" : "#111111");
  root.style.setProperty("--accent", accent.value);
  const surface = dark ? Math.min(255, panel + 12) : Math.max(0, panel - 12);
  const surface2 = dark ? Math.min(255, panel + 24) : Math.max(0, panel - 24);
  root.style.setProperty("--mathia-bg", `rgb(${bg}, ${bg}, ${bg})`);
  root.style.setProperty("--mathia-sidebar", `rgb(${panel}, ${panel}, ${panel})`);
  root.style.setProperty("--mathia-surface", `rgb(${surface}, ${surface}, ${surface})`);
  root.style.setProperty("--mathia-surface-2", `rgb(${surface2}, ${surface2}, ${surface2})`);
  root.style.setProperty("--mathia-text", dark ? "#ffffff" : "#111111");
  root.style.setProperty("--mathia-accent", accent.value);
  root.style.colorScheme = dark ? "dark" : "light";

  writeStorage("mathia-tone", tone.value);
  writeStorage("mathia-accent", accent.value);
}

tone.value = readStorage("mathia-tone", "85");
accent.value = readStorage("mathia-accent", "#24b6a3");

tone.addEventListener("input", applyTheme);
accent.addEventListener("input", applyTheme);
applyTheme();

function showPage(pageId) {
  if (!document.getElementById(pageId)) return;

  pages.forEach(page => {
    page.hidden = page.id !== pageId;
  });

  navButtons.forEach(button => {
    if (button.dataset.page === pageId) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

navButtons.forEach(button => {
  button.addEventListener("click", () => {
    const pageId = button.dataset.page;
    showPage(pageId);

    if (pageId === "chat") {
      messageInput.value = "";
      status.textContent = "";
      messageInput.focus();
    }
  });
});

showPage("chat");
messageInput.value = "";


function syncPlugin(input) {
  const key = `mathia-plugin-${input.dataset.plugin}`;
  input.checked = readStorage(key, String(input.checked)) === "true";
}

document.querySelectorAll("input[data-plugin]").forEach(syncPlugin);

const pluginList = document.querySelector("#plugin-list");

if (pluginList) {
  const observer = new MutationObserver(records => {
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (!(node instanceof Element)) return;
        if (node.matches("input[data-plugin]")) syncPlugin(node);
        node.querySelectorAll("input[data-plugin]").forEach(syncPlugin);
      });
    });
  });

  observer.observe(pluginList, { childList: true, subtree: true });
}

document.addEventListener("change", event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (!input.matches("[data-plugin]")) return;

  writeStorage(`mathia-plugin-${input.dataset.plugin}`, String(input.checked));
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("No se pudo registrar el service worker:", error);
    });
  });
}