import { supabase } from "@/integrations/supabase/client";

export interface SubjectResultRow {
  student_id: string;
  student_name: string;
  student_code: string | null;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  passed: boolean;
  exams_published: number;
  exams_finished: number;
  is_released: boolean;
  certificate_status: "pending" | "eligible" | "not_eligible";
  certificate_code: string | null;
}

const fail = (message: string): never => {
  throw new Error(message);
};

export async function listSubjectResults(offeringId: string): Promise<SubjectResultRow[]> {
  const { data, error } = await supabase.rpc("admin_subject_results", { _offering: offeringId });
  if (error) fail(error.message);
  return (data ?? []) as unknown as SubjectResultRow[];
}

export async function recalculateSubject(offeringId: string): Promise<number> {
  const { data, error } = await supabase.rpc("result_recalculate", { _offering: offeringId });
  if (error) fail(error.message);
  return Number(data ?? 0);
}

export async function releaseSubjectResult(studentId: string, offeringId: string, eligible: boolean): Promise<void> {
  const { error } = await supabase.rpc("result_release_subject", {
    _student: studentId,
    _offering: offeringId,
    _eligible: eligible,
  });
  if (error) fail(error.message);
}
