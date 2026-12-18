import { createClient } from "@supabase/supabase-js";

// Both values are public by design (the publishable key only works within your Row Level Security rules).
// They can be overridden with VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in Vercel.
export const supabaseUrl: string =
  import.meta.env.VITE_SUPABASE_URL ?? "https://tscsomlpvopgbmflzrzm.supabase.co";

export const supabaseKey: string =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_l4yrdHASiI_31lFR0TexdQ_6fG9zZd4";

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
