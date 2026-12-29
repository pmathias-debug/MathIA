export function initializeChat() {
  const form = document.querySelector("#chat-form");
  const input = document.querySelector("#message");
  const status = document.querySelector("#status");

  if (!form || !input || !status) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const message = input.value.trim();

    if (!message) {
      status.textContent = "Escribe un mensaje primero.";
      return;
    }

    status.textContent = "Mensaje preparado.";

    window.dispatchEvent(
      new CustomEvent("mathia:message", {
        detail: { message }
      })
    );
  });
}
