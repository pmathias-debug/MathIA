import { supabase } from "./database.js";

const authPanel = document.querySelector("#auth-panel");
const authForm = document.querySelector("#auth-form");
const authEmail = document.querySelector("#auth-email");
const authPassword = document.querySelector("#auth-password");
const togglePassword = document.querySelector("#toggle-password");
const passwordMeter = document.querySelector("#password-meter");
const passwordStrengthFill = document.querySelector("#password-strength-fill");
const passwordStrengthMarker = document.querySelector("#password-strength-marker");
const passwordStrengthLabel = document.querySelector("#password-strength-label");
const passwordStrengthPanel = document.querySelector("#password-strength");
const authTitle = document.querySelector("#auth-title");
const authSubmitButton = document.querySelector("#auth-submit-button");
let authMode = "signin";
let currentSession = null;
let historyUserId = null;
let historyLoadId = 0;
const authStatus = document.querySelector("#auth-status");
const signupButton = document.querySelector("#signup-button");
const githubLoginButton = document.querySelector("#github-login-button");
const googleLoginButton = document.querySelector("#google-login-button");
const topLoginButton = document.querySelector("#top-login-button");
const topSignupButton = document.querySelector("#top-signup-button");
const accountActions = document.querySelector("#account-actions");
const signoutButton = document.querySelector("#signout-button");
const userBar = document.querySelector("#user-bar");
const userEmail = document.querySelector("#user-email");
const chatSection = document.querySelector("#chat");
const chatForm = document.querySelector("#chat-form");
const messageInput = document.querySelector("#message");
const status = document.querySelector("#status");
const sendButton = document.querySelector("#send-button");
const conversation = document.querySelector("#conversation");

function updatePasswordStrength() {
  const password = authPassword.value;
  let score = 0;

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;

  const percent = score === 0 ? 0 : (score / 4) * 100;
  const color = score <= 1 ? "#ef4444" : score === 2 ? "#eab308" : score === 3 ? "#84cc16" : "#22c55e";
  passwordStrengthFill.style.width = `${percent}%`;
  passwordStrengthFill.style.backgroundColor = color;
  passwordStrengthMarker.style.left = `${Math.max(0, Math.min(100, percent))}%`;
  passwordStrengthMarker.style.backgroundColor = color;
  passwordMeter.setAttribute("aria-valuenow", String(score));

  const labels = ["Escribe una contraseña", "Débil", "Aceptable", "Buena", "Segura"];
  passwordStrengthLabel.textContent = labels[score];
  passwordStrengthLabel.style.color = password ? color : "var(--muted, #aaa)";
}

togglePassword.addEventListener("click", () => {
  const showing = authPassword.type === "text";
  authPassword.type = showing ? "password" : "text";
  togglePassword.setAttribute("aria-pressed", String(!showing));
  togglePassword.setAttribute("aria-label", showing ? "Mostrar contraseña" : "Ocultar contraseña");
  togglePassword.title = showing ? "Mostrar contraseña" : "Ocultar contraseña";
  authPassword.focus();
});

authPassword.addEventListener("input", updatePasswordStrength);
updatePasswordStrength();

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "signup";
  authTitle.textContent = registering ? "Crear tu cuenta de MathIA" : "Inicia sesión para continuar";
  authSubmitButton.textContent = registering ? "Registrarme" : "Iniciar sesión";
  signupButton.textContent = registering ? "Ya tengo cuenta" : "Crear cuenta";
  passwordStrengthPanel.hidden = !registering;
  authPassword.autocomplete = registering ? "new-password" : "current-password";
  authStatus.textContent = registering
    ? "Elige una contraseña y revisa su indicador de seguridad."
    : "";
  updatePasswordStrength();
}

setAuthMode("signin");

function setSignedIn(session) {
  currentSession = session;
  const user = session?.user;
  const signedIn = Boolean(user && !user.is_anonymous);

  // El chat permanece disponible también para visitantes.
  chatSection.hidden = false;
  userBar.hidden = !signedIn;
  accountActions.hidden = signedIn;
  userEmail.textContent = signedIn ? user.email ?? "Sesión activa" : "";

  // El formulario solo aparece cuando el visitante pulsa un botón de cuenta.
  if (signedIn) {
    authPanel.hidden = true;
    if (historyUserId !== user.id) {
      historyUserId = user.id;
      loadChatHistory(user.id);
    }
  } else {
    historyUserId = null;
    historyLoadId++;
    conversation.replaceChildren();
  }
}

topLoginButton.addEventListener("click", () => {
  authPanel.hidden = false;
  setAuthMode("signin");
  authEmail.focus();
  authPanel.scrollIntoView({ behavior: "smooth", block: "center" });
});

function showMessage(text, kind = "assistant") {
  const article = document.createElement("article");
  article.className = `chat-message chat-message-${kind}`;
  const label = document.createElement("strong");
  label.textContent = kind === "user" ? "Tú" : "MathIA";
  const content = document.createElement("p");
  content.textContent = text;
  article.append(label, content);
  conversation.append(article);
  article.scrollIntoView({ behavior: "smooth", block: "end" });
}

async function loadChatHistory(userId) {
  const loadId = ++historyLoadId;
  status.textContent = "Cargando tus conversaciones...";

  const { data, error } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (loadId !== historyLoadId || historyUserId !== userId) return;

  if (error) {
    console.error("No se pudo cargar el historial:", error.message);
    status.textContent = "No se pudo cargar el historial. Puedes seguir usando MathIA.";
    return;
  }

  conversation.replaceChildren();
  (data ?? []).reverse().forEach(item => {
    showMessage(item.content, item.role === "user" ? "user" : "assistant");
  });
  status.textContent = "";
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (authMode === "signup") {
    await createAccount();
    return;
  }

  authStatus.textContent = "Verificando cuenta...";
  const email = authEmail.value.trim();
  const password = authPassword.value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const errorCode = error.code || "";
    const errorMessage = (error.message || "").toLowerCase();
    if (errorCode === "email_not_confirmed" || errorMessage.includes("email not confirmed")) {
      authStatus.textContent = "Tu correo todavía no está confirmado. Revisa tu bandeja de entrada y confirma el registro desde el mensaje de Supabase.";
    } else {
      authStatus.textContent = "No se pudo iniciar sesión. Comprueba que el correo sea el mismo con el que creaste la cuenta y que la contraseña esté escrita correctamente.";
    }
    console.error("Error de inicio de sesión:", error.message);
    return;
  }

  authStatus.textContent = "";
  authForm.reset();
  setAuthMode("signin");
  setSignedIn(data.session);
});

async function createAccount() {
  authStatus.textContent = "Creando cuenta...";
  const email = authEmail.value.trim();
  const password = authPassword.value;

  if (!email || password.length < 6) {
    authStatus.textContent = "Escribe un correo válido y una contraseña de al menos 6 caracteres.";
    return;
  }

  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    authStatus.textContent = "No se pudo crear la cuenta. Revisa los datos e inténtalo otra vez.";
    console.error("Error de registro:", error.message);
    return;
  }

  // Después del registro, dejar al usuario en la pantalla de inicio de sesión.
  // Si Supabase inició la sesión automáticamente, la cerramos para respetar ese flujo.
  if (data.session) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error("La cuenta se creó, pero no se pudo cerrar la sesión automática:", signOutError.message);
    }
  }

  setSignedIn(null);
  authPassword.value = "";
  setAuthMode("signin");
  authEmail.value = email;
  authStatus.textContent = data.session
    ? "¡Cuenta creada exitosamente! Ahora inicia sesión con tu correo y contraseña."
    : "¡Cuenta creada exitosamente! Revisa tu correo para confirmar el registro y después inicia sesión.";
}
if (githubLoginButton) {
  githubLoginButton.addEventListener("click", async () => {
    githubLoginButton.disabled = true;
    authStatus.textContent = "Conectando con GitHub...";

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: window.location.origin + window.location.pathname
        }
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error al iniciar sesión con GitHub:", error);
      authStatus.textContent = "No se pudo conectar con GitHub. Comprueba que el proveedor esté habilitado en Supabase.";
      githubLoginButton.disabled = false;
    }
  });
} else {
  console.warn("MathIA: no se encontró el botón #github-login-button en esta página.");
}

if (googleLoginButton) {
  googleLoginButton.addEventListener("click", async () => {
    googleLoginButton.disabled = true;
    authStatus.textContent = "Conectando con Google...";

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + window.location.pathname
        }
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error al iniciar sesión con Google:", error);
      authStatus.textContent = "No se pudo conectar con Google. Comprueba que el proveedor esté habilitado en Supabase.";
      googleLoginButton.disabled = false;
    }
  });
} else {
  console.warn("MathIA: no se encontró el botón #google-login-button en esta página.");
}

signupButton.addEventListener("click", () => {
  setAuthMode(authMode === "signup" ? "signin" : "signup");
});

topSignupButton.addEventListener("click", () => {
  authPanel.hidden = false;
  setAuthMode("signup");
  authEmail.focus();
  authPanel.scrollIntoView({ behavior: "smooth", block: "center" });
});

signoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    status.textContent = "No se pudo cerrar la sesión.";
    console.error("Error al cerrar sesión:", error.message);
  }
});

chatForm.addEventListener("submit", async event => {
  event.preventDefault();
  const message = messageInput.value.trim();
  if (!message) return;

  if (!currentSession?.user || currentSession.user.is_anonymous) {
    status.textContent = "Puedes explorar MathIA. Para enviar mensajes, inicia sesión o regístrate.";
    authPanel.hidden = false;
    setAuthMode("signin");
    authEmail.focus();
    return;
  }

  sendButton.disabled = true;
  sendButton.textContent = "Pensando...";
  status.textContent = "MathIA está preparando una respuesta.";
  showMessage(message, "user");

  try {
    const { data, error } = await supabase.functions.invoke("mathia-chat", {
      body: { message }
    });

    if (error) {
      console.error("Error de la función MathIA:", error.message);
      throw new Error("No se pudo contactar con MathIA. Comprueba tu sesión e inténtalo otra vez.");
    }

    if (!data?.answer) throw new Error(data?.error || "MathIA no devolvió una respuesta.");

    showMessage(data.answer, "assistant");
    status.textContent = "";
    messageInput.value = "";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
  } finally {
    sendButton.disabled = false;
    sendButton.innerHTML = 'Enviar <span aria-hidden="true">↗</span>';
    messageInput.focus();
  }
});

supabase.auth.onAuthStateChange((_event, session) => setSignedIn(session));
const { data: { session } } = await supabase.auth.getSession();
setSignedIn(session);
