import { supabase } from "./database.js";

const $ = selector => document.querySelector(selector);
const authPanel = $("#auth-panel");
const authForm = $("#auth-form");
const authEmail = $("#auth-email");
const authPassword = $("#auth-password");
const authStatus = $("#auth-status");
const authTitle = $("#auth-title");
const authSubmitButton = $("#auth-submit-button");
const signupButton = $("#signup-button");
const githubLoginButton = $("#github-login-button");
const googleLoginButton = $("#google-login-button");
const topLoginButton = $("#top-login-button");
const topSignupButton = $("#top-signup-button");
const accountActions = $("#account-actions");
const sidebarAccount = $("#sidebar-account");
const sidebarGuest = $("#sidebar-guest");
const profileAvatar = $("#profile-avatar");
const profileName = $("#profile-name");
const profileEmail = $("#profile-email");
const avatarInput = $("#avatar-input");
const avatarButton = $("#avatar-button");
const profileSettingsButton = $("#profile-settings-button");
const profileNameInput = $("#profile-name-input");
const saveProfileName = $("#save-profile-name");
const profileSettingsStatus = $("#profile-settings-status");
const signoutButton = $("#signout-button");
const chatSection = $("#chat");
const chatForm = $("#chat-form");
const messageInput = $("#message");
const status = $("#status");
const sendButton = $("#send-button");
const voiceInputButton = $("#voice-input-button");
const conversation = $("#conversation");
const chatWelcome = $("#chat-welcome");

let authMode = "signin";
let currentSession = null;
let historyUserId = null;
let historyLoadId = 0;
let recognition = null;

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "signup";
  authTitle.textContent = registering ? "Crear tu cuenta de MathIA" : "Inicia sesión para continuar";
  authSubmitButton.textContent = registering ? "Registrarme" : "Iniciar sesión";
  signupButton.textContent = registering ? "Ya tengo cuenta" : "Crear cuenta";
  $("#password-strength").hidden = !registering;
  authPassword.autocomplete = registering ? "new-password" : "current-password";
  authStatus.textContent = "";
}
setAuthMode("signin");

const togglePassword = $("#toggle-password");
togglePassword?.addEventListener("click", () => {
  const showing = authPassword.type === "text";
  authPassword.type = showing ? "password" : "text";
  togglePassword.setAttribute("aria-pressed", String(!showing));
  togglePassword.setAttribute("aria-label", showing ? "Mostrar contraseña" : "Ocultar contraseña");
  togglePassword.title = showing ? "Mostrar contraseña" : "Ocultar contraseña";
});
authPassword.addEventListener("input", () => {
  const panel = $("#password-strength");
  const score = [
    authPassword.value.length >= 8,
    authPassword.value.length >= 12,
    /[a-z]/.test(authPassword.value) && /[A-Z]/.test(authPassword.value),
    /\d/.test(authPassword.value) || /[^A-Za-z0-9]/.test(authPassword.value)
  ].filter(Boolean).length;
  const percent = score * 25;
  $("#password-strength-fill").style.width = percent + "%";
  $("#password-strength-marker").style.left = percent + "%";
  $("#password-meter").setAttribute("aria-valuenow", String(score));
  $("#password-strength-label").textContent = ["Escribe una contraseña","Débil","Aceptable","Buena","Segura"][score];
});

function displayName(user) {
  return user?.user_metadata?.full_name || user?.user_metadata?.name ||
    user?.email?.split("@")[0] || "Mi cuenta";
}

function updateProfileUI(user) {
  const name = displayName(user);
  profileName.textContent = name;
  profileEmail.textContent = user.email || "Cuenta conectada";
  profileNameInput.value = user.user_metadata?.full_name || user.user_metadata?.name || "";
  const avatar = user.user_metadata?.avatar_url;
  if (avatar) {
    profileAvatar.src = avatar;
  } else {
    profileAvatar.src = "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#263b3a"/><circle cx="40" cy="30" r="14" fill="#24b6a3"/><path d="M14 76c2-17 12-26 26-26s24 9 26 26" fill="#24b6a3"/></svg>'
    );
  }
}

function setSignedIn(session) {
  currentSession = session;
  const user = session?.user;
  const signedIn = Boolean(user && !user.is_anonymous);
  chatSection.hidden = false;
  accountActions.hidden = signedIn;
  sidebarAccount.hidden = !signedIn;
  sidebarGuest.hidden = signedIn;
  authPanel.hidden = signedIn || authPanel.hidden;
  if (signedIn) {
    updateProfileUI(user);
    if (historyUserId !== user.id) {
      historyUserId = user.id;
      messageInput.value = "";
      messageInput.style.height = "auto";
      loadChatHistory(user.id);
      loadRecentConversations(user.id);
    }
  } else {
    historyUserId = null;
    historyLoadId++;
    conversation.replaceChildren();
  }
}

function openAuth(mode) {
  authPanel.hidden = false;
  setAuthMode(mode);
  authEmail.focus();
  authPanel.scrollIntoView({ behavior: "smooth", block: "center" });
}
topLoginButton.addEventListener("click", () => openAuth("signin"));
topSignupButton.addEventListener("click", () => openAuth("signup"));

function speak(text, button) {
  if (!("speechSynthesis" in window)) {
    status.textContent = "La lectura de audio no está disponible en este navegador.";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-CO";
  utterance.rate = 1;
  utterance.onstart = () => { if (button) button.textContent = "Reproduciendo…"; };
  utterance.onend = () => { if (button) button.textContent = "Escuchar respuesta"; };
  utterance.onerror = () => { if (button) button.textContent = "Escuchar respuesta"; };
  window.speechSynthesis.speak(utterance);
}

function showMessage(text, kind = "assistant") {
  const article = document.createElement("article");
  article.className = `chat-message chat-message-${kind}`;
  const label = document.createElement("strong");
  label.textContent = kind === "user" ? "Tú" : "MathIA";
  const content = document.createElement("p");
  content.textContent = text;
  article.append(label, content);
  if (kind === "assistant") {
    const audio = document.createElement("button");
    audio.type = "button";
    audio.className = "message-audio";
    audio.textContent = "Escuchar respuesta";
    audio.addEventListener("click", () => speak(text, audio));
    article.append(audio);
  }
  conversation.append(article);
  article.scrollIntoView({ behavior: "smooth", block: "end" });
  chatWelcome.hidden = conversation.children.length > 0;
}

async function loadChatHistory(userId) {
  const loadId = ++historyLoadId;
  status.textContent = "";
  const { data, error } = await supabase.from("chat_messages")
    .select("role, content").eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(100);
  if (loadId !== historyLoadId || historyUserId !== userId) return;
  if (error) {
    console.error("Historial:", error.message);
    status.textContent = "No se pudo cargar el historial.";
    return;
  }
  conversation.replaceChildren();
  (data || []).reverse().forEach(item => showMessage(item.content, item.role));
  chatWelcome.hidden = conversation.children.length > 0;
  status.textContent = "";
}

async function loadRecentConversations(userId) {
  const list = $("#recent-list");
  if (!list || !userId) return;
  const { data, error } = await supabase.from("chat_messages")
    .select("role, content, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Recientes:", error.message);
    list.replaceChildren();
    const note = document.createElement("p");
    note.className = "recent-empty";
    note.textContent = "No se pudieron cargar tus mensajes recientes.";
    list.append(note);
    return;
  }

  const entries = [];
  [...(data || [])].reverse().forEach(item => {
    if (item.role === "user") {
      entries.push({ prompt: item.content, answer: "", createdAt: item.created_at });
    } else if (item.role === "assistant" && entries.length) {
      const last = entries[entries.length - 1];
      if (!last.answer) last.answer = item.content;
    }
  });

  list.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "recent-empty";
    empty.textContent = "Todavía no tienes mensajes guardados. Cuando hables con MathIA, aparecerán aquí.";
    list.append(empty);
    return;
  }

  entries.reverse().forEach(entry => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recent-item";
    const copy = document.createElement("span");
    copy.className = "recent-item-copy";
    const title = document.createElement("strong");
    title.textContent = entry.prompt.length > 90 ? entry.prompt.slice(0, 87) + "…" : entry.prompt;
    const date = document.createElement("small");
    date.textContent = entry.createdAt
      ? new Date(entry.createdAt).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })
      : "Mensaje guardado";
    copy.append(title, date);
    const arrow = document.createElement("span");
    arrow.className = "recent-item-arrow";
    arrow.textContent = "›";
    button.append(copy, arrow);
    button.addEventListener("click", () => {
      $('nav [data-page="chat"]').click();
      status.textContent = "";
      showMessage(entry.prompt, "user");
      if (entry.answer) showMessage(entry.answer, "assistant");
    });
    list.append(button);
  });
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  const email = authEmail.value.trim();
  const password = authPassword.value;
  authStatus.textContent = authMode === "signup" ? "Creando cuenta…" : "Verificando cuenta…";
  const result = authMode === "signup"
    ? await supabase.auth.signUp({ email, password })
    : await supabase.auth.signInWithPassword({ email, password });
  if (result.error) {
    authStatus.textContent = result.error.message;
    return;
  }
  if (authMode === "signup" && !result.data.session) {
    authStatus.textContent = "Cuenta creada. Revisa tu correo para confirmar el registro.";
    return;
  }
  authPanel.hidden = true;
  if (result.data.session) setSignedIn(result.data.session);
});

signupButton.addEventListener("click", () => setAuthMode(authMode === "signup" ? "signin" : "signup"));

async function oauth(provider, button) {
  button.disabled = true;
  authStatus.textContent = `Conectando con ${provider === "github" ? "GitHub" : "Google"}…`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) {
    authStatus.textContent = error.message;
    button.disabled = false;
  }
}
githubLoginButton?.addEventListener("click", () => oauth("github", githubLoginButton));
googleLoginButton?.addEventListener("click", () => oauth("google", googleLoginButton));

signoutButton?.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) status.textContent = "No se pudo cerrar la sesión: " + error.message;
  else {
    conversation.replaceChildren();
    chatWelcome.hidden = false;
    authPanel.hidden = true;
  }
});

profileSettingsButton?.addEventListener("click", () => {
  $('[data-page="settings"]').click();
  profileNameInput.focus();
});

saveProfileName?.addEventListener("click", async () => {
  if (!currentSession?.user) return;
  const fullName = profileNameInput.value.trim();
  if (!fullName) {
    profileSettingsStatus.textContent = "Escribe un nombre para tu perfil.";
    return;
  }
  const { data, error } = await supabase.auth.updateUser({ data: { full_name: fullName } });
  profileSettingsStatus.textContent = error ? error.message : "Nombre actualizado.";
  if (!error) updateProfileUI(data.user);
});

avatarButton?.addEventListener("click", () => avatarInput.click());
avatarInput?.addEventListener("change", async () => {
  const file = avatarInput.files?.[0];
  if (!file || !currentSession?.user) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    profileSettingsStatus.textContent = "Elige una imagen JPG, PNG o WEBP de máximo 2 MB.";
    avatarInput.value = "";
    return;
  }
  profileSettingsStatus.textContent = "Actualizando foto…";
  const extension = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${currentSession.user.id}/avatar.${extension}`;
  const { error: uploadError } = await supabase.storage.from("profile-avatars").upload(path, file, {
    upsert: true, contentType: file.type, cacheControl: "3600"
  });
  if (uploadError) {
    profileSettingsStatus.textContent = "No se pudo subir la foto: " + uploadError.message;
    return;
  }
  const { data: urlData } = supabase.storage.from("profile-avatars").getPublicUrl(path);
  const avatarUrl = urlData.publicUrl + "?v=" + Date.now();
  const { data, error } = await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
  profileSettingsStatus.textContent = error ? error.message : "Foto de perfil actualizada.";
  if (!error) updateProfileUI(data.user);
  avatarInput.value = "";
});

chatForm.addEventListener("submit", async event => {
  event.preventDefault();
  const message = messageInput.value.trim();
  if (!message) return;
  if (!currentSession?.user || currentSession.user.is_anonymous) {
    status.textContent = "Inicia sesión para conversar y guardar tu historial.";
    openAuth("signin");
    return;
  }

  sendButton.disabled = true;

  status.textContent = "";
  showMessage(message, "user");
  messageInput.value = "";
  messageInput.style.height = "auto";

  try {
    const { data, error } = await supabase.functions.invoke("mathia-chat", { body: { message } });
    if (error) {
      let detail = "";
      try { detail = (await error.context.clone().json()).error || ""; } catch {}
      throw new Error(detail || error.message || "No se pudo contactar con MathIA.");
    }
    if (!data?.answer) throw new Error(data?.error || "MathIA no devolvió una respuesta.");
    showMessage(data.answer, "assistant");
    status.textContent = "";
  } catch (error) {
    console.error("MathIA:", error);
    status.textContent = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
  } finally {
    if (currentSession?.user?.id) loadRecentConversations(currentSession.user.id);
    sendButton.disabled = false;

    messageInput.focus();
  }
});

$('nav [data-page="chat"]').addEventListener("click", () => {
  historyLoadId++;
  conversation.replaceChildren();
  chatWelcome.hidden = false;
});

messageInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    if (!sendButton.disabled) chatForm.requestSubmit();
  }
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = Math.min(messageInput.scrollHeight, 180) + "px";
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "es-CO";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onstart = () => voiceInputButton.classList.add("is-listening");
  recognition.onend = () => voiceInputButton.classList.remove("is-listening");
  recognition.onerror = () => {
    voiceInputButton.classList.remove("is-listening");
    status.textContent = "No se pudo activar el micrófono. Revisa los permisos del navegador.";
  };
  recognition.onresult = event => {
    let transcript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
    messageInput.value = transcript;
    messageInput.dispatchEvent(new Event("input"));
  };
  voiceInputButton.addEventListener("click", () => {
    try { recognition.start(); } catch { recognition.stop(); }
  });
} else {
  voiceInputButton.disabled = true;
  voiceInputButton.title = "El dictado no es compatible con este navegador";
}

supabase.auth.onAuthStateChange((_event, session) => setSignedIn(session));
const { data: { session } } = await supabase.auth.getSession();
setSignedIn(session);
