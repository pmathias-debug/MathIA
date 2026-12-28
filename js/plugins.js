const container = document.querySelector("#plugin-list");

async function loadPlugins() {
  if (!container) return;

  container.textContent = "Cargando complementos...";

  try {
    const response = await fetch("./plugins/catalog.json");

    if (!response.ok) {
      throw new Error("No se pudo cargar el catálogo.");
    }

    const plugins = await response.json();

    if (!Array.isArray(plugins)) {
      throw new Error("El catálogo debe contener una lista.");
    }

    container.replaceChildren();

    if (plugins.length === 0) {
      container.textContent = "No hay complementos disponibles.";
      return;
    }

    for (const plugin of plugins) {
      const card = document.createElement("div");
      card.className = "plugin-card";

      const label = document.createElement("label");
      label.style.display = "flex";
      label.style.alignItems = "center";
      label.style.justifyContent = "space-between";
      label.style.gap = "16px";
      label.style.width = "100%";

      const info = document.createElement("span");
      const name = document.createElement("strong");
      const description = document.createElement("small");

      name.textContent = plugin.name;
      description.textContent = plugin.description;
      info.append(name, description);

      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.dataset.plugin = plugin.id;

      const key = `mathia-plugin-${plugin.id}`;
      let saved = null;

      try {
        saved = localStorage.getItem(key);
      } catch (error) {
        console.warn("No se pudo leer la configuración:", error);
      }

      toggle.checked = saved === null
        ? Boolean(plugin.enabledByDefault)
        : saved === "true";

      label.append(info, toggle);
      card.append(label);

      if (plugin.id === "calculator") {
        card.style.flexDirection = "column";
        card.style.alignItems = "stretch";

        const open = document.createElement("button");
        open.type = "button";
        open.textContent = "Abrir calculadora";
        open.hidden = !toggle.checked;

        open.addEventListener("click", async () => {
          open.disabled = true;

          try {
            const { openCalculator } =
              await import("../plugins/calculator.js");

            openCalculator();
          } catch (error) {
            console.error("Error al abrir la calculadora:", error);
            open.textContent = "Reintentar abrir calculadora";
          } finally {
            open.disabled = false;
          }
        });

        toggle.addEventListener("change", () => {
          open.hidden = !toggle.checked;
        });

        card.append(open);
      }

      toggle.addEventListener("change", () => {
        try {
          localStorage.setItem(key, String(toggle.checked));
        } catch (error) {
          console.warn("No se pudo guardar el complemento:", error);
        }
      });

      container.append(card);
    }
  } catch (error) {
    container.textContent = error.message;
    console.error(error);
  }
}

loadPlugins();