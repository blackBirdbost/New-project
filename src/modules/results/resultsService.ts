import { supabase } from "@/integrations/supabase/client";

export interface PendingItem {
  attempt_id: string;
  exam_title: string;
  subject: string;
  student_name: string;
  student_code: string | null;
  submitted_at: string;
  pending: number;
}

export interface GradingItem {
  id: string;
  statement: string;
  marking_guide: string | null;
  marks: number;
  answer: string | null;
  grading_status: "auto" | "pending" | "graded";
  marks_awarded: number;
  feedback: string | null;
}

export interface GradingAttempt {
  attempt_id: string;
  exam_title: string;
  student_name: string;
  student_code: string | null;
  submitted_at: string;
  items: GradingItem[];
}

export interface ResultRow {
  attempt_id: string;
  exam_id: string;
  exam_title: string;
  exam_date: string;
  subject: string;
  grade: number;
  stream: string | null;
  academic_year: string;
  student_name: string;
  student_code: string | null;
  attempt_number: number;
  submitted_at: string;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  passed: boolean | null;
  grading_status: "pending" | "complete";
  time_spent_seconds: number;
}

export const resultLabel = (r: ResultRow) =>
  r.grading_status === "pending" ? "Pending grading" : r.passed ? "Passed" : "Failed";

export async function listPendingGrading(): Promise<PendingItem[]> {
  const { data, error } = await supabase.rpc("list_pending_grading");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as PendingItem[];
}

export async function getGradingAttempt(attemptId: string): Promise<GradingAttempt> {
  const { data, error } = await supabase.rpc("get_grading_attempt", { _attempt: attemptId });
  if (error) throw new Error(error.message);
  return data as unknown as GradingAttempt;
}

export async function gradeWritten(answerId: string, marks: number, feedback: string): Promise<{ pending_left: number }> {
  const { data, error } = await supabase.rpc("grade_written_answer", { _answer: answerId, _marks: marks, _feedback: feedback });
  if (error) throw new Error(error.message);
  return data as unknown as { pending_left: number };
}

export async function listResults(examId: string | null): Promise<ResultRow[]> {
  const { data, error } = await supabase.rpc("admin_list_results", { _exam: examId });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ResultRow[];
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadResultsCsv(rows: ResultRow[]): void {
  const header = ["Student", "Student ID", "Grade", "Stream", "Subject", "Examination", "Academic year", "Attempt",
    "Submitted", "Marks", "Total marks", "Percentage", "Result", "Minutes spent"];
  const lines = rows.map((r) => [
    r.student_name, r.student_code ?? "", r.grade, r.stream ?? "Common", r.subject, r.exam_title, r.academic_year,
    r.attempt_number, new Date(r.submitted_at).toLocaleString(), r.marks_obtained, r.total_marks,
    r.grading_status === "complete" ? r.percentage : "", resultLabel(r), Math.round(r.time_spent_seconds / 60),
  ]);
  const text = "\uFEFF" + [header, ...lines].map((l) => l.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `results_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
