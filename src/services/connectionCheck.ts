import { supabaseUrl, supabaseKey } from "@/integrations/supabase/client";

// Calls the Supabase Auth health endpoint to confirm the project is reachable with this key.
export async function checkSupabaseConnection(): Promise<boolean> {
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/health`, { headers: { apikey: supabaseKey } });
    return res.ok;
  } catch {
    return false;
  }
}
