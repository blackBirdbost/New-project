import { supabase } from "@/integrations/supabase/client";

export type QuestionType = "mcq" | "fill_blank" | "matching" | "written";
export type Difficulty = "easy" | "medium" | "hard";
export type QStatus = "draft" | "published" | "archived";
export type Purpose = "practice" | "exam";

export const typeLabels: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  fill_blank: "Fill in the blank",
  matching: "Matching",
  written: "Written",
};

export const purposeLabels: Record<Purpose, string> = { practice: "Practice", exam: "Exam" };
export const purposeHelp: Record<Purpose, string> = {
  practice: "Untimed. Students practice these any time in the Training Center.",
  exam: "Timed. Used only in examinations. Students never see these in practice.",
};

export interface QuestionSummary {
  id: string;
  chapter_id: string;
  question_type: QuestionType;
  purpose: Purpose;
  statement: string;
  marks: number;
  difficulty: Difficulty;
  status: QStatus;
}

export interface QuestionDetail extends QuestionSummary {
  explanation: string | null;
  marking_guide: string | null;
  case_sensitive: boolean;
  partial_marks: boolean;
  question_options: { label: string; option_text: string; is_correct: boolean }[];
  accepted_answers: { blank_index: number; answer_text: string }[];
  matching_pairs: { position: number; left_text: string; right_text: string }[];
}

export interface SavePayload {
  type: QuestionType;
  purpose: Purpose;
  statement: string;
  explanation: string;
  marking_guide: string;
  marks: number;
  difficulty: Difficulty;
  status: QStatus;
  case_sensitive: boolean;
  partial_marks: boolean;
  options: { label: string; text: string; correct: boolean }[];
  answers: { blank: number; text: string }[];
  pairs: { left: string; right: string }[];
}

export async function listQuestions(chapterId: string): Promise<QuestionSummary[]> {
  const { data, error } = await supabase
    .from("questions")
    .select("id, chapter_id, question_type, purpose, statement, marks, difficulty, status")
    .eq("chapter_id", chapterId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as QuestionSummary[]).map((q) => ({ ...q, marks: Number(q.marks) }));
}

export async function getQuestion(id: string): Promise<QuestionDetail | null> {
  const { data, error } = await supabase
    .from("questions")
    .select("*, question_options(label, option_text, is_correct), accepted_answers(blank_index, answer_text), matching_pairs(position, left_text, right_text)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const q = data as unknown as QuestionDetail;
  return { ...q, marks: Number(q.marks) };
}

export async function saveQuestion(id: string | null, chapterId: string, payload: SavePayload): Promise<string> {
  const { data, error } = await supabase.rpc("save_question", { _id: id, _chapter: chapterId, _data: payload });
  if (error) throw new Error(error.message);
  return data as unknown as string;
}

export async function setQuestionStatus(id: string, status: QStatus): Promise<void> {
  const { error } = await supabase.from("questions").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}
