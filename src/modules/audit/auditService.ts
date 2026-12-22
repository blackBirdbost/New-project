import { supabase } from "@/integrations/supabase/client";

export interface AuditRow {
  id: string;
  created_at: string;
  actor: string;
  actor_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_name: string | null;
  details: Record<string, unknown> | null;
}

export async function listAudit(search: string, action: string): Promise<AuditRow[]> {
  const { data, error } = await supabase.rpc("admin_list_audit", {
    _search: search.trim() || null,
    _action: action || null,
    _limit: 200,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as AuditRow[];
}

export async function listAuditActions(): Promise<string[]> {
  const { data, error } = await supabase.rpc("admin_audit_actions");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as string[];
}
