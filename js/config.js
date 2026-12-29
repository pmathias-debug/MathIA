export const MATHIA_CONFIG = {
  name: "MathIA",
  version: "3.0.0",
  storagePrefix: "mathia-",

  supabase: {
    url: "https://hpzubayjcinnzaeyflqn.supabase.co",
    // La clave pública se configurará después.
    publishableKey: "sb_publishable_XvqSI41PmQtQX3IIt6q3aA_JHs_EC2g"
  },

  ai: {
    model: "gpt-5-mini",
    endpoint: "/functions/v1/mathia-chat"
  }
};
