import { supabase } from "@/integrations/supabase/client"; // change if needed
import type { Offering } from "./types";

const db = supabase as any;

export async function call(name: string, args: object) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

export async function getOfferings(): Promise<Offering[]> {
  const { data, error } = await db
    .from("subject_offerings")
    .select("id, grades(number), subjects(name), streams(name)")
    .eq("is_active", true);
  if (error) throw new Error(error.message);
  return data ?? [];
}
