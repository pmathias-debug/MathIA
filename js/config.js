export const MATHIA_CONFIG = {
  name: "MathIA",
  version: "3.0.0",
  storagePrefix: "mathia-",

  supabase: {
    url: "https://hpzubayjcinnzaeyflqn.supabase.co",
    // La clave pública se configurará después.
    publishableKey: ""
  },

  ai: {
    model: "gpt-5-mini",
    endpoint: "/functions/v1/mathia-chat"
  }
};
