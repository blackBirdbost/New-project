import { supabase } from "@/integrations/supabase/client";

export type OptionLabel = "A" | "B" | "C" | "D";

export interface StudentMockItem {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  subject: string;
  created_at: string;
  question_count: number;
  attempts_used: number;
  in_progress: boolean;
  latest_percentage: number | null;
  can_retake: boolean;
}

export interface MockStart {
  attempt_id: string;
  deadline_at: string;
  duration_minutes: number;
  total: number;
}

export interface MockQuestion {
  id: string;
  position: number;
  statement: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  selected: OptionLabel | null;
}

export interface MockSubmitResult {
  total: number;
  answered: number;
  correct: number;
  percentage: number;
}

export interface MockResultSummary {
  submitted_count: number;
  open_attempt_id: string | null;
  can_reexam: boolean;
  latest: {
    attempt_id: string;
    attempt_number: number;
    submitted_at: string;
    total: number;
    answered: number;
    correct: number;
    percentage: number;
  } | null;
}

export interface MockReviewQuestion {
  position: number;
  statement: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  selected: OptionLabel | null;
  correct: OptionLabel;
  explanation: string | null;
}

export interface MockReview {
  attempt_number: number;
  percentage: number;
  questions: MockReviewQuestion[];
}

const fail = (message: string): never => {
  throw new Error(message);
};

export async function listMyMockExams(): Promise<StudentMockItem[]> {
  const { data, error } = await supabase.rpc("mock_student_list");
  if (error) fail(error.message);
  return (data ?? []) as unknown as StudentMockItem[];
}

export async function getMyMockResults(mockId: string): Promise<MockResultSummary> {
  const { data, error } = await supabase.rpc("mock_student_results", { _mock: mockId });
  if (error) fail(error.message);
  return data as unknown as MockResultSummary;
}

export async function startMockExam(mockId: string): Promise<MockStart> {
  const { data, error } = await supabase.rpc("mock_start", { _mock: mockId });
  if (error) fail(error.message);
  return data as unknown as MockStart;
}

export async function getMockQuestions(attemptId: string): Promise<MockQuestion[]> {
  const { data, error } = await supabase.rpc("mock_get_questions", { _attempt: attemptId });
  if (error) fail(error.message);
  return (data ?? []) as unknown as MockQuestion[];
}

export async function saveMockAnswer(attemptId: string, questionId: string, label: OptionLabel): Promise<void> {
  const { error } = await supabase.rpc("mock_save_answer", {
    _attempt: attemptId,
    _question: questionId,
    _label: label,
  });
  if (error) fail(error.message);
}

export async function submitMockExam(attemptId: string): Promise<MockSubmitResult> {
  const { data, error } = await supabase.rpc("mock_submit", { _attempt: attemptId });
  if (error) fail(error.message);
  return data as unknown as MockSubmitResult;
}

export async function getMockReview(attemptId: string): Promise<MockReview> {
  const { data, error } = await supabase.rpc("mock_student_review", { _attempt: attemptId });
  if (error) fail(error.message);
  return data as unknown as MockReview;
}
