import { supabase } from "@/integrations/supabase/client";
import type { AccountStatus } from "@/types/auth";

export interface TeacherAssignment {
  id: string;
  offering_id: string;
  subject: string;
  grade: number | null;
  stream: string | null;
}

export interface TeacherRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  school_name: string | null;
  status: AccountStatus;
  created_at: string;
  assignments: TeacherAssignment[];
}

export async function listTeachers(): Promise<TeacherRow[]> {
  const { data, error } = await supabase.rpc("admin_list_teachers");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as TeacherRow[];
}

// Reuses the same approve, reject and suspend function as the Students page.
export async function setTeacherStatus(userId: string, status: AccountStatus): Promise<void> {
  const { error } = await supabase.rpc("admin_set_account_status", { _user: userId, _status: status });
  if (error) throw new Error(error.message);
}

export async function setTeacherAssignment(teacherId: string, offeringId: string, assign: boolean): Promise<void> {
  const { error } = await supabase.rpc("admin_set_teacher_assignment", {
    _teacher: teacherId,
    _offering: offeringId,
    _assign: assign,
  });
  if (error) throw new Error(error.message);
}
