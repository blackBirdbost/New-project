import { supabase } from "@/integrations/supabase/client";
import type { QStatus } from "@/modules/questions/questionService";

type One<T> = T | T[] | null;
export const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export type ExamType = "chapter" | "subject" | "monthly" | "semester" | "mock" | "comprehensive" | "final_preparation";
export const examTypeLabels: Record<ExamType, string> = {
  chapter: "Chapter examination",
  subject: "Subject examination",
  monthly: "Monthly examination",
  semester: "Semester examination",
  mock: "Mock examination",
  comprehensive: "Comprehensive examination",
  final_preparation: "Final preparation examination",
};

export type ResultsRelease = "immediate" | "after_end" | "manual";
export const releaseLabels: Record<ResultsRelease, string> = {
  immediate: "Right after the student submits",
  after_end: "After the examination window ends",
  manual: "When I release them",
};

export interface ExamRow {
  id: string;
  title: string;
  description: string | null;
  offering_id: string;
  exam_type: ExamType;
  duration_minutes: number;
  pass_percentage: number;
  max_attempts: number;
  starts_at: string;
  ends_at: string;
  randomize_questions: boolean;
  randomize_options: boolean;
  results_release: ResultsRelease;
  results_released: boolean;
  certificate_eligible: boolean;
  total_marks: number;
  status: QStatus;
  subject_offerings: One<{
    subjects: One<{ name: string }>;
    grades: One<{ number: number }>;
    streams: One<{ name: string }>;
  }>;
}

export const examSubjectLabel = (e: ExamRow) => {
  const o = one(e.subject_offerings);
  const name = one(o?.subjects ?? null)?.name ?? "Subject";
  const grade = one(o?.grades ?? null)?.number;
  const stream = one(o?.streams ?? null)?.name;
  return `${name} · Grade ${grade ?? "?"}${stream ? ` · ${stream}` : ""}`;
};

const SELECT = "*, subject_offerings(subjects(name), grades(number), streams(name))";

export interface ExamPayload {
  title: string;
  description: string;
  offering_id: string;
  exam_type: ExamType;
  duration_minutes: number;
  pass_percentage: number;
  max_attempts: number;
  starts_at: string;
  ends_at: string;
  randomize_questions: boolean;
  randomize_options: boolean;
  results_release: ResultsRelease;
  certificate_eligible: boolean;
  status: QStatus;
}

export interface PoolQuestion {
  id: string;
  statement: string;
  question_type: string;
  marks: number;
  difficulty: string;
  chapter_id: string;
  chapters: One<{ title: string; sort_order: number }>;
}

export async function listExams(): Promise<ExamRow[]> {
  const { data, error } = await supabase.from("examinations").select(SELECT).order("starts_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ExamRow[];
}

export async function getExam(id: string): Promise<ExamRow | null> {
  const { data, error } = await supabase.from("examinations").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as ExamRow | null) ?? null;
}

export async function countAttempts(examId: string): Promise<number> {
  const { count, error } = await supabase
    .from("examination_attempts").select("id", { count: "exact", head: true }).eq("exam_id", examId);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getExamQuestionIds(examId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("examination_questions").select("question_id, position").eq("exam_id", examId).order("position");
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as { question_id: string }[]).map((r) => r.question_id);
}

export async function listPool(offeringId: string): Promise<PoolQuestion[]> {
  const { data, error } = await supabase
    .from("questions")
    .select("id, statement, question_type, marks, difficulty, chapter_id, created_at, chapters!inner(title, sort_order, offering_id, archived_at)")
    .eq("status", "published")
    .eq("purpose", "exam")
    .eq("chapters.offering_id", offeringId)
    .is("chapters.archived_at", null)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as PoolQuestion[]).map((q) => ({ ...q, marks: Number(q.marks) }));
}

export async function saveExam(id: string | null, payload: ExamPayload): Promise<string> {
  const { data, error } = await supabase.rpc("save_exam", { _id: id, _data: payload });
  if (error) throw new Error(error.message);
  return data as unknown as string;
}

export async function setExamQuestions(examId: string, ids: string[]): Promise<void> {
  const { error } = await supabase.rpc("set_exam_questions", { _exam: examId, _ids: ids });
  if (error) throw new Error(error.message);
}

export async function pickExamQuestions(
  examId: string, chapters: string[], count: number, difficulty: string, includeWritten: boolean
): Promise<number> {
  const { data, error } = await supabase.rpc("pick_exam_questions", {
    _exam: examId, _chapters: chapters, _count: count, _difficulty: difficulty || null, _include_written: includeWritten,
  });
  if (error) throw new Error(error.message);
  return data as unknown as number;
}

export async function releaseResults(examId: string, released: boolean): Promise<void> {
  const { error } = await supabase.rpc("release_exam_results", { _exam: examId, _released: released });
  if (error) throw new Error(error.message);
}

export async function closeExpiredAttempts(): Promise<number> {
  const { data, error } = await supabase.rpc("admin_finalize_expired_attempts");
  if (error) throw new Error(error.message);
  return data as unknown as number;
}


export async function setExamStatus(id: string, status: "draft" | "published" | "archived"): Promise<void> {
  const { error } = await supabase.from("examinations").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteExam(id: string): Promise<void> {
  const { error } = await (supabase as any).rpc("admin_delete_exam", { _exam: id });
  if (error) throw new Error(error.message);
}
