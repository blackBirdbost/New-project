import { supabase } from "@/integrations/supabase/client";

export interface CumulativeSubject {
  offering_id: string;
  subject: string;
  percentage: number;
  passed: boolean;
  finished: boolean;
  is_released: boolean;
  certificate_status: "pending" | "eligible" | "not_eligible";
}

export interface CumulativeRow {
  student_id: string;
  student_name: string;
  student_code: string | null;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  subjects_passed: number;
  subjects_total: number;
  is_released: boolean;
  subjects: CumulativeSubject[];
}

export interface SubjectDecision {
  offering_id: string;
  eligible: boolean;
}

const fail = (message: string): never => {
  throw new Error(message);
};

export async function listCumulative(grade: number, stream: string): Promise<CumulativeRow[]> {
  const { data, error } = await supabase.rpc("admin_cumulative_list", { _grade: grade, _stream: stream });
  if (error) fail(error.message);
  return (data ?? []) as unknown as CumulativeRow[];
}

export async function recalculateCumulative(grade: number, stream: string): Promise<number> {
  const { data, error } = await supabase.rpc("result_cumulative_recalculate", { _grade: grade, _stream: stream });
  if (error) fail(error.message);
  return Number(data ?? 0);
}

export async function releaseCumulative(
  studentId: string,
  grade: number,
  stream: string,
  decisions: SubjectDecision[]
): Promise<void> {
  const { error } = await supabase.rpc("result_release_cumulative", {
    _student: studentId,
    _grade: grade,
    _stream: stream,
    _decisions: decisions,
  });
  if (error) fail(error.message);
}
