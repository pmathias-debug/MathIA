import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { MATHIA_CONFIG } from "./config.js";

export const supabase = createClient(
  MATHIA_CONFIG.supabase.url,
  MATHIA_CONFIG.supabase.publishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);
