(() => {
  const closeButton = document.querySelector("#close-sidebar");
  const openButton = document.querySelector("#open-sidebar");
  if (!closeButton || !openButton) return;

  const storageKey = "mathia-sidebar-collapsed";
  const setCollapsed = collapsed => {
    document.body.classList.toggle("sidebar-collapsed", collapsed);
    openButton.setAttribute("aria-expanded", String(!collapsed));
    openButton.setAttribute("aria-label", collapsed ? "Abrir barra lateral" : "Cerrar barra lateral");
    try { localStorage.setItem(storageKey, String(collapsed)); } catch (error) {
      console.warn("No se pudo guardar el estado de la barra lateral:", error);
    }
  };

  let saved = false;
  try { saved = localStorage.getItem(storageKey) === "true"; } catch {}
  setCollapsed(saved);
  closeButton.addEventListener("click", () => setCollapsed(true));
  openButton.addEventListener("click", () => setCollapsed(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !document.body.classList.contains("sidebar-collapsed")) {
      setCollapsed(true);
    }
  });
})();