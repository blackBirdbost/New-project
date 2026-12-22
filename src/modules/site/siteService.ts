import { supabase } from "@/integrations/supabase/client";

export async function getSiteText(): Promise<Record<string, string>> {
  const { data, error } = await supabase.rpc("get_site_text");
  if (error) throw new Error(error.message);
  return (data ?? {}) as Record<string, string>;
}

export async function setSiteText(key: string, value: string): Promise<void> {
  const { error } = await supabase.rpc("admin_set_site_text", { _key: key, _value: value });
  if (error) throw new Error(error.message);
}
