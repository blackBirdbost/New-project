import { supabase } from "@/integrations/supabase/client";

export type TrainingMode = "chapter" | "subject" | "random" | "weak" | "full_revision" | "custom";
export type TType = "mcq" | "fill_blank" | "matching";
export type AnswerValue = string | string[];

export const modeInfo: Record<TrainingMode, { label: string; text: string }> = {
  chapter: { label: "Chapter practice", text: "Practice one chapter of a subject." },
  subject: { label: "Subject practice", text: "Mixed questions from all chapters of a subject." },
  random: { label: "Random practice", text: "A random mix from all your subjects." },
  weak: { label: "Weak topic practice", text: "Questions you answered wrongly last time." },
  full_revision: { label: "Full subject revision", text: "Every question of a subject in chapter order, up to 100." },
  custom: { label: "Custom practice", text: "Choose your own subject, chapter and filters." },
};

export const tTypeLabels: Record<TType, string> = {
  mcq: "Multiple choice",
  fill_blank: "Fill in the blank",
  matching: "Matching",
};

export interface TQuestion {
  id: string;
  type: TType;
  statement: string;
  marks: number;
  difficulty: string;
  options: { label: string; text: string }[] | null;
  blanks: number | null;
  lefts: string[] | null;
  rights: string[] | null;
}

export interface StartResult {
  session_id: string;
  mode: TrainingMode;
  questions: TQuestion[];
}

export interface ReviewItem {
  id: string;
  type: TType;
  statement: string;
  explanation: string | null;
  marks: number;
  marks_awarded: number;
  is_correct: boolean | null;
  student_answer: unknown;
  options: { label: string; text: string; correct: boolean }[] | null;
  accepted: string[][] | null;
  pairs: { left: string; right: string }[] | null;
}

export interface ReviewSession {
  id: string;
  mode: TrainingMode;
  total_questions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  total_marks: number;
  marks_obtained: number;
  percentage: number;
  time_spent_seconds: number;
}

export interface Review {
  session: ReviewSession;
  items: ReviewItem[];
}

type One<T> = T | T[] | null;

function one<T>(v: One<T>): T | null {
  return Array.isArray(v) ? v[0] ?? null : v;
}

export interface HistoryRow {
  id: string;
  mode: TrainingMode;
  total_questions: number;
  correct: number;
  percentage: number;
  marks_obtained: number;
  total_marks: number;
  completed_at: string | null;
  chapters: One<{ title: string }>;
  subject_offerings: One<{ subjects: One<{ name: string }> }>;
}

export const historyTitle = (h: HistoryRow): string =>
  one(one(h.subject_offerings)?.subjects ?? null)?.name ?? "Mixed practice";

export const historyChapter = (h: HistoryRow): string | null => one(h.chapters)?.title ?? null;

export async function startTraining(p: {
  mode: TrainingMode;
  offeringId: string | null;
  chapterId: string | null;
  count: number;
  difficulty: string;
  types: TType[];
}): Promise<StartResult> {
  const { data, error } = await supabase.rpc("start_training", {
    _mode: p.mode,
    _offering: p.offeringId,
    _chapter: p.chapterId,
    _count: p.count,
    _difficulty: p.difficulty,
    _types: p.types,
  });
  if (error) throw new Error(error.message);
  return data as unknown as StartResult;
}

export async function submitTraining(sessionId: string, answers: Record<string, AnswerValue>): Promise<Review> {
  const { data, error } = await supabase.rpc("submit_training", { _session: sessionId, _answers: answers });
  if (error) throw new Error(error.message);
  return data as unknown as Review;
}

export async function getReview(sessionId: string): Promise<Review> {
  const { data, error } = await supabase.rpc("get_training_review", { _session: sessionId });
  if (error) throw new Error(error.message);
  return data as unknown as Review;
}

export async function listHistory(): Promise<HistoryRow[]> {
  const { data, error } = await supabase
    .from("training_sessions")
    .select(
      "id, mode, total_questions, correct, percentage, marks_obtained, total_marks, completed_at, chapters(title), subject_offerings(subjects(name))"
    )
    .eq("status", "completed")
    .order("completed_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as HistoryRow[];
}
