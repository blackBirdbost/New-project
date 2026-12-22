import { supabase } from "@/integrations/supabase/client";
import type { AccountStatus } from "@/types/auth";

export interface StudentTableRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  student_id: string | null;
  school_name: string | null;
  status: AccountStatus;
  created_at: string;
  photo_path: string | null;
  grade_id: string | null;
  grade: number | null;
  stream_id: string | null;
  stream: string | null;
}

export async function listStudentTable(): Promise<StudentTableRow[]> {
  const { data, error } = await supabase.rpc("admin_student_table");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as StudentTableRow[];
}

export async function setStudentStatus(userId: string, status: AccountStatus): Promise<void> {
  const { error } = await supabase.rpc("admin_set_account_status", { _user: userId, _status: status });
  if (error) throw new Error(error.message);
}

export async function setStudentPlacement(userId: string, gradeId: string, streamId: string | null): Promise<void> {
  const { error } = await supabase.rpc("admin_set_student_placement", {
    _user: userId,
    _grade: gradeId,
    _stream: streamId,
  });
  if (error) throw new Error(error.message);
}
