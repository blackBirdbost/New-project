import { supabase } from "@/integrations/supabase/client";

export async function saveSettings(values: Record<string, string>): Promise<void> {
  const { error } = await supabase.rpc("admin_save_settings", { _values: values });
  if (error) throw new Error(error.message);
}
