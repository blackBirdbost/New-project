import { supabase } from "@/integrations/supabase/client";
import type { AccountStatus } from "@/types/auth";

export interface StudentRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  student_id: string | null;
  school_name: string | null;
  status: AccountStatus;
  created_at: string;
  grade: number | null;
  stream: string | null;
}

export interface AdminStats {
  students: number;
  pending: number;
  approved: number;
  suspended: number;
  subjects: number;
  chapters: number;
}

export async function listStudents(): Promise<StudentRow[]> {
  const { data, error } = await supabase.rpc("admin_list_students");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as StudentRow[];
}

export async function setStudentStatus(userId: string, status: AccountStatus): Promise<void> {
  const { error } = await supabase.rpc("admin_set_account_status", { _user: userId, _status: status });
  if (error) throw new Error(error.message);
}

export async function getAdminStats(): Promise<AdminStats> {
  const { data, error } = await supabase.rpc("admin_dashboard_stats");
  if (error) throw new Error(error.message);
  return data as unknown as AdminStats;
  }
