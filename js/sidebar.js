(() => {
  const closeButton = document.querySelector("#close-sidebar");
  const openButton = document.querySelector("#open-sidebar");

  if (!closeButton || !openButton) return;

  const storageKey = "mathia-sidebar-collapsed";

  function setCollapsed(collapsed) {
    document.body.classList.toggle("sidebar-collapsed", collapsed);

    openButton.setAttribute("aria-expanded", String(!collapsed));

    try {
      localStorage.setItem(storageKey, String(collapsed));
    } catch (error) {
      console.warn("No se pudo guardar la preferencia.", error);
    }
  }

  let saved = false;

  try {
    saved = localStorage.getItem(storageKey) === "true";
  } catch {}

  setCollapsed(saved);

  closeButton.addEventListener("click", () => setCollapsed(true));
  openButton.addEventListener("click", () => setCollapsed(false));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setCollapsed(true);
  });
})();
