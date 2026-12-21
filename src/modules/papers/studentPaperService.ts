import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { AnswerValue, Review, StartResult } from "@/modules/training/trainingService";

// Untyped client: the generated Supabase types don't know these functions.
const db = supabase as unknown as SupabaseClient;

export interface StudentCategory {
  number: number;
  name: string;
}

export interface StudentPaper {
  id: string;
  title: string;
  description: string | null;
  category_number: number;
  offering_id: string;
  question_count: number;
}

export interface StudentPaperList {
  categories: StudentCategory[];
  papers: StudentPaper[];
}

export async function listStudentPapers(): Promise<StudentPaperList> {
  const { data, error } = await db.rpc("list_exam_parts");
  if (error) throw new Error(error.message);
  const d = (data ?? {}) as Partial<StudentPaperList>;
  return { categories: d.categories ?? [], papers: d.papers ?? [] };
}

export async function startPaper(paperId: string): Promise<StartResult> {
  const { data, error } = await db.rpc("start_exam_part", { _paper: paperId });
  if (error) throw new Error(error.message);
  return data as StartResult;
}

export async function submitPaper(
  attemptId: string,
  answers: Record<string, AnswerValue>
): Promise<Review> {
  const { data, error } = await db.rpc("submit_exam_part", {
    _attempt: attemptId,
    _answers: answers,
  });
  if (error) throw new Error(error.message);
  return data as Review;
}
