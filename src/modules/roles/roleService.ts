import { supabase } from "@/integrations/supabase/client";
import type { AccountStatus } from "@/types/auth";

export type ManagedRole = "teacher" | "super_admin";

export interface RoleAccount {
  id: string;
  full_name: string;
  email: string;
  status: AccountStatus;
  roles: string[];
}

export async function listRoleAccounts(): Promise<RoleAccount[]> {
  const { data, error } = await supabase.rpc("admin_list_roles");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as RoleAccount[];
}

export async function setAccountRole(userId: string, role: ManagedRole, grant: boolean): Promise<void> {
  const { error } = await supabase.rpc("admin_set_role", { _user: userId, _role: role, _grant: grant });
  if (error) throw new Error(error.message);
}
