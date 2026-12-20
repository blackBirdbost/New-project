import { supabase } from "@/integrations/supabase/client";

export type Level = "new" | "ok" | "weak" | "strong";

export interface Overall {
  training_sessions: number;
  training_average: number | null;
  questions_answered: number;
  questions_correct: number;
  exams_completed: number;
  exam_average: number | null;
  certificates: number;
}

export interface MonthRow {
  month: string;
  training_sessions: number;
  training_average: number | null;
  exams: number;
  exam_average: number | null;
}

export interface Summary {
  overall: Overall;
  monthly: MonthRow[];
}

export interface SubjectProgress {
  offering_id: string;
  subject: string;
  sessions: number;
  answered: number;
  correct: number;
  accuracy: number | null;
  level: Level;
  exams: number;
  exam_average: number | null;
}

export interface ChapterProgress {
  chapter_id: string;
  chapter: string;
  offering_id: string;
  subject: string;
  answered: number;
  correct: number;
  accuracy: number;
  level: Level;
}

export interface Recommendation {
  kind: "weak_chapter" | "review_wrong" | "start_subject";
  message: string;
  offering_id: string | null;
  chapter_id: string | null;
}

export interface YearHistory {
  academic_year: string;
  grade: number;
  stream: string | null;
  is_current: boolean;
  practice_sessions: number;
  practice_average: number | null;
  exams_completed: number;
  exam_average: number | null;
  certificates: number;
  subjects: string[];
}

async function call<T>(fn: string): Promise<T> {
  const { data, error } = await supabase.rpc(fn);
  if (error) throw new Error(error.message);
  return data as unknown as T;
}

export const getSummary = () => call<Summary>("my_progress_summary");
export const getSubjectProgress = async () => (await call<SubjectProgress[] | null>("my_progress_subjects")) ?? [];
export const getChapterProgress = async () => (await call<ChapterProgress[] | null>("my_progress_chapters")) ?? [];
export const getRecommendations = async () => (await call<Recommendation[] | null>("my_recommendations")) ?? [];
export const getHistory = async () => (await call<YearHistory[] | null>("my_academic_history")) ?? [];
