import { supabase } from "@/integrations/supabase/client";

export type AnswerValue = string | string[];
export type ExamQType = "mcq" | "fill_blank" | "matching" | "written";

export interface AvailableExam {
  id: string;
  title: string;
  description: string | null;
  exam_type: string;
  subject: string;
  duration_minutes: number;
  total_marks: number;
  pass_percentage: number;
  starts_at: string;
  ends_at: string;
  max_attempts: number;
  attempts_used: number;
  active_attempt_id: string | null;
  server_now: string;
}

export interface ExamQuestion {
  id: string;
  type: ExamQType;
  statement: string;
  marks: number;
  options: { label: string; text: string }[] | null;
  blanks: number | null;
  lefts: string[] | null;
  rights: string[] | null;
}

export interface AttemptPayload {
  attempt: {
    id: string;
    exam_id: string;
    title: string;
    status: "in_progress" | "submitted";
    started_at: string;
    deadline_at: string;
    duration_minutes: number;
    total_marks: number;
    attempt_number: number;
    server_now: string;
  };
  questions: ExamQuestion[];
  answers: Record<string, AnswerValue>;
}

export interface MyExamResult {
  attempt_id: string;
  exam_id: string;
  title: string;
  subject: string;
  attempt_number: number;
  submitted_at: string;
  time_spent_seconds: number;
  pass_percentage: number;
  visible: boolean;
  grading_status: "pending" | "complete";
  total_marks: number | null;
  marks_obtained: number | null;
  percentage: number | null;
  passed: boolean | null;
  can_review: boolean;
}

export interface ReviewItem {
  id: string;
  type: ExamQType;
  statement: string;
  explanation: string | null;
  marking_guide: string | null;
  marks: number;
  marks_awarded: number;
  is_correct: boolean | null;
  grading_status: "auto" | "pending" | "graded";
  teacher_feedback: string | null;
  student_answer: unknown;
  options: { label: string; text: string; correct: boolean }[] | null;
  accepted: string[][] | null;
  pairs: { position: number; left: string; right: string }[] | null;
}

export interface ExamReview {
  exam: { title: string; pass_percentage: number };
  result: {
    total_marks: number;
    marks_obtained: number;
    percentage: number;
    passed: boolean | null;
    grading_status: "pending" | "complete";
    time_spent_seconds: number;
  };
  items: ReviewItem[];
}

export async function listAvailableExams(): Promise<AvailableExam[]> {
  const { data, error } = await supabase.rpc("list_available_exams");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as AvailableExam[];
}

export async function startExam(examId: string): Promise<AttemptPayload> {
  const { data, error } = await supabase.rpc("start_exam", { _exam: examId });
  if (error) throw new Error(error.message);
  return data as unknown as AttemptPayload;
}

export async function getAttempt(attemptId: string): Promise<AttemptPayload> {
  const { data, error } = await supabase.rpc("get_exam_attempt", { _attempt: attemptId });
  if (error) throw new Error(error.message);
  return data as unknown as AttemptPayload;
}

export async function saveAnswers(attemptId: string, answers: Record<string, AnswerValue>): Promise<{ status: string }> {
  const { data, error } = await supabase.rpc("save_exam_answers", { _attempt: attemptId, _answers: answers });
  if (error) throw new Error(error.message);
  return data as unknown as { status: string };
}

export async function submitExam(attemptId: string, answers: Record<string, AnswerValue>): Promise<void> {
  const { error } = await supabase.rpc("submit_exam", { _attempt: attemptId, _answers: answers });
  if (error) throw new Error(error.message);
}

export async function listMyResults(): Promise<MyExamResult[]> {
  const { data, error } = await supabase.rpc("list_my_exam_results");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as MyExamResult[];
}

export async function getExamReview(attemptId: string): Promise<ExamReview> {
  const { data, error } = await supabase.rpc("get_exam_review", { _attempt: attemptId });
  if (error) throw new Error(error.message);
  return data as unknown as ExamReview;
}
