(() => {
  const pet = document.querySelector("#chat-pet");
  const enabled = document.querySelector("#pets-enabled");
  const choice = document.querySelector("#pet-choice");
  const speech = document.querySelector("#pet-speech");
  const status = document.querySelector("#pet-settings-status");
  const tabs = document.querySelectorAll("[data-settings-tab]");
  const panels = document.querySelectorAll("[data-settings-panel]");
  if (!pet || !enabled || !choice) return;

  const read = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
    catch { return fallback; }
  };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };

  enabled.checked = read("mathia-pets-enabled", "true") === "true";
  choice.value = read("mathia-pet-choice", "cat");

  function syncPet() {
    pet.dataset.pet = choice.value;
    pet.hidden = !enabled.checked || document.querySelector("#chat")?.hidden !== false;
  }
  enabled.addEventListener("change", () => {
    save("mathia-pets-enabled", String(enabled.checked));
    if (status) status.textContent = enabled.checked ? "Mascota activada." : "Mascota desactivada.";
    syncPet();
  });
  choice.addEventListener("change", () => {
    save("mathia-pet-choice", choice.value);
    if (status) status.textContent = "Tu mascota ha cambiado.";
    syncPet();
  });
  tabs.forEach(tab => tab.addEventListener("click", () => {
    tabs.forEach(item => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.settingsPanel !== tab.dataset.settingsTab; });
  }));

  pet.addEventListener("click", () => {
    pet.classList.remove("is-petted");
    void pet.offsetWidth;
    pet.classList.add("is-petted");
    speech.textContent = ["¡Qué gusto!", "¡Otra caricia!", "¡Sigamos aprendiendo!"][Math.floor(Math.random() * 3)];
    speech.classList.add("is-visible");
    window.clearTimeout(pet._speechTimer);
    pet._speechTimer = window.setTimeout(() => speech.classList.remove("is-visible"), 1700);
    window.setTimeout(() => pet.classList.remove("is-petted"), 700);
  });

  const observer = new MutationObserver(syncPet);
  const chat = document.querySelector("#chat");
  if (chat) observer.observe(chat, { attributes: true, attributeFilter: ["hidden"] });
  syncPet();
})();
